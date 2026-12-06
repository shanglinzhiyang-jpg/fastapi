#!/usr/bin/env node
// DOT-NPB canvas_qa.js — Canvas の中の描画を検査する道具（DOM の検査では見つからない問題用）。
//
// 使い方：
//   node canvas_qa.js <html> <state.json> <out_dir> [--screens home,live,card,catcher,schedule]
//        [--widths 320,360,390,412,768,1024,1440 | 960x540 ...] [--orient portrait,landscape] [--dpr 1]
//   幅の指定は「W」（高さは向きから決める。横のときスマホの幅 320/360/390/412 は横に持った形 640x320 などにする）か「WxH」（そのまま使う。向きの指定は見ない）。
//   出力：<out_dir>/report.json・report.md・<画面>_<WxH>.png（そのまま）・<画面>_<WxH>_qa.png（問題に枠）。
//
// しくみ：
//   ページのスクリプトより前に初期化スクリプトを入れ、CanvasRenderingContext2D.prototype の描画関数
//   （fillText/strokeText/measureText/fillRect/strokeRect/clearRect/fill/stroke/drawImage/putImageData、
//   パスの関数、clip/save/restore）を包む。requestAnimationFrame も包み、「次の1フレーム」だけ、
//   描画の命令とその画面上の箱（いまの変換を当てた device 座標）・切り取りの箱・当たり判定の数を記録する。
//   文字の箱は measureText の actualBoundingBox*（textAlign/textBaseline を反映ずみ）と maxWidth から作る。
//   コントラストは fillText の直前に、その箱の下の画素を getImageData で読んで、文字の色を重ねた色と比べる。
//   当たり判定は、縦は PT.hits（ptHit が登録。論理 390 幅）、横は最上位の場面の hits（論理 640×360）と
//   モーダルの m.rects を、そのフレームの直後に読む。
//   Math.random は初期化スクリプトで、種を固定して呼ばれた回数を数える関数に置きかえる（state_hash.js と同じ形）。
//   この道具自身は Math.random を呼ばない。
//   AI戦略（捕手リード）は DOM のダイアログなので、DOM 用の簡単な検査（文字の大きさ・切れ・押せる所・コントラスト）をする。
//
// 読むだけ：ゲームの状態は、使い捨てのページの中でだけ変わる（試合の生中継を進める）。ファイルには出力先しか書かない。
'use strict';
const fs = require('fs'), path = require('path');
// dot-npb-design 版：作業場所のパスを書きこまない。playwright は ① ふつうの require（NODE_PATH を含む）
// ② 環境変数 DOTNPB_PLAYWRIGHT（playwright のフォルダ）③ この機械の既定 /opt/node-tools/node_modules/playwright の順にさがす。
let chromium; {
  const tries = ['playwright', process.env.DOTNPB_PLAYWRIGHT, '/opt/node-tools/node_modules/playwright'].filter(Boolean); let err;
  for (const t of tries) { try { ({ chromium } = require(t)); break; } catch (e) { err = e; } }
  if (!chromium) { console.error('playwright が見つからない。NODE_PATH か DOTNPB_PLAYWRIGHT を設定する: ' + (err && err.message)); process.exit(2); }
}

// ---------------- 引数 ----------------
const argv = process.argv.slice(2), pos = [], opt = {};
for (let i = 0; i < argv.length; i++) { if (argv[i].startsWith('--')) { opt[argv[i].slice(2)] = argv[i + 1]; i++; } else pos.push(argv[i]); }
if (pos.length < 3) { console.error('usage: node canvas_qa.js <html> <state.json> <out_dir> [--screens home,live,card,catcher,schedule] [--widths 360,390,960x540] [--orient portrait,landscape] [--dpr 1]'); process.exit(2); }
const [FILE, STATE, OUT] = pos.map(p => path.resolve(p));
const SCREENS = (opt.screens || 'home,schedule,card,catcher,live').split(',').map(s => s.trim()).filter(Boolean);
const ORIENTS = (opt.orient || 'portrait,landscape').split(',').map(s => s.trim()).filter(Boolean);
const DPR = +(opt.dpr || 1);
const PH = { 320: 640, 360: 780, 390: 844, 412: 915 }, LH = { 844: 390, 960: 540, 1024: 768, 1440: 900 };
const VIEWPORTS = [];
for (const tok of (opt.widths || '320,360,390,412,768,1024,1440').split(',').map(s => s.trim()).filter(Boolean)) {
  const m = /^(\d+)x(\d+)$/.exec(tok);
  if (m) { if (!VIEWPORTS.some(v => v.w === +m[1] && v.h === +m[2])) VIEWPORTS.push({ w: +m[1], h: +m[2] }); continue; }
  const w = +tok; if (!w) continue;
  for (const o of ORIENTS) {
    let v;
    if (o === 'portrait') v = { w, h: PH[w] || Math.round(w * 4 / 3) };
    else v = PH[w] ? { w: PH[w], h: w } : w === 768 ? { w: 1024, h: 768 } : LH[w] ? { w, h: LH[w] } : { w, h: Math.round(w * 9 / 16) }; // 横：スマホの幅は「横に持ったとき」（例 390 → 844x390）
    if (o === 'landscape' && v.h >= v.w) continue;
    if (!VIEWPORTS.some(x => x.w === v.w && x.h === v.h)) VIEWPORTS.push(v);
  }
}
fs.mkdirSync(OUT, { recursive: true });
const T0 = Date.now(); const el = () => ((Date.now() - T0) / 1000).toFixed(0) + 's';

// ---------------- しきい値 ----------------
const TH = {
  tapPortrait: 44, tapLandscape: 32, tapB: 24, tapA: 16,
  textMinC: 11, textMinB: 9,
  overlapFrac: 0.25,
  overdrawN: 8, overdrawPctD: 5, cellCss: 8,
  layerCover: 0.6, layerAlpha: 0.35,
  idleFpsD: 20,
};

// ---------------- ページに入れる計測（ページのスクリプトより前） ----------------
function INIT() {
  // 種を固定し、呼ばれた回数を数える Math.random（state_hash.js v2b と同じ形）
  let rx = 1; window.__cqaRand = 0;
  window.__cqaReseed = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } rx = h || 1; };
  window.__cqaReseed('cqa61');
  Math.random = function () { window.__cqaRand++; rx ^= rx << 13; rx >>>= 0; rx ^= rx >>> 17; rx ^= rx << 5; rx >>>= 0; return rx / 4294967296; };
  window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { };

  const P = CanvasRenderingContext2D.prototype, O = {};
  const Q = window.__cqa = { rec: false, armed: null, frame: null, opCount: 0, watch: null, watchOps: 0, tsN: 0, cvIds: new Map(), cvList: [], drawFrames: 0, rafCbs: 0, lastTs: -1, tsDrew: false };
  const cvId = cv => { let i = Q.cvIds.get(cv); if (i == null) { i = Q.cvList.length; Q.cvIds.set(cv, i); Q.cvList.push(cv); } return i; };
  const ST = new WeakMap();
  const st = c => { let s = ST.get(c); const cv = c.canvas; if (!s || s.w !== cv.width || s.h !== cv.height) { s = { clip: null, stack: [], pb: null, rectOnly: true, w: cv.width, h: cv.height }; ST.set(c, s); } return s; };
  const addPt = (s, M, x, y) => { const X = M.a * x + M.c * y + M.e, Y = M.b * x + M.d * y + M.f; const b = s.pb; if (!b) s.pb = [X, Y, X, Y]; else { if (X < b[0]) b[0] = X; if (Y < b[1]) b[1] = Y; if (X > b[2]) b[2] = X; if (Y > b[3]) b[3] = Y; } };
  const isAxis = M => Math.abs(M.b) < 1e-9 && Math.abs(M.c) < 1e-9;
  const boxOf = (M, x0, y0, x1, y1) => { const xs = [], ys = []; for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) { xs.push(M.a * x + M.c * y + M.e); ys.push(M.b * x + M.d * y + M.f); } return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  const inter = (a, b) => !a ? (b ? b.slice() : null) : !b ? a.slice() : [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
  const parseCol = s => {
    if (typeof s !== 'string') return null;
    let m = /^#([0-9a-f]{6})$/i.exec(s); if (m) { const n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255, 1]; }
    m = /^rgba?\(([^)]+)\)$/.exec(s); if (m) { const p = m[1].split(',').map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
    return null;
  };
  // グラデーションの色の不透明度（最小・最大）を覚える
  const GA = new WeakMap(); let nz = null;
  const normCol = s => { const d = parseCol(s); if (d) return d; try { if (!nz) nz = new OffscreenCanvas(1, 1).getContext('2d'); nz.fillStyle = '#000'; nz.fillStyle = s; return parseCol(nz.fillStyle); } catch (e) { return null; } };
  const oStop = CanvasGradient.prototype.addColorStop;
  CanvasGradient.prototype.addColorStop = function (o, col) { try { const c = normCol(String(col)); const g = GA.get(this) || { amin: 1, amax: 0, n: 0 }; if (c) { g.amin = Math.min(g.amin, c[3]); g.amax = Math.max(g.amax, c[3]); g.n++; } else g.unk = 1; GA.set(this, g); } catch (e) { } return oStop.apply(this, arguments); };
  const styleInfo = (c, which) => { const v = c[which]; const col = parseCol(v); const o = { col, kind: col ? 'solid' : (v && v.constructor ? v.constructor.name : typeof v), ga: c.globalAlpha, comp: c.globalCompositeOperation }; if (!col && v instanceof CanvasGradient) { const g = GA.get(v); if (g && g.n && !g.unk) { o.amin = g.amin; o.amax = g.amax; } } return o; };
  const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const hitLen = () => { const f = Q.frame; if (!f) return null; let a = -1, b = -1, m = -1; try { if (f.PT) a = f.PT.hits.length; } catch (e) { } try { if (f.sc) { b = f.sc.hits ? f.sc.hits.length : -1; m = f.sc.modal && f.sc.modal.rects ? f.sc.modal.rects.length : -1; } } catch (e) { } return [a, b, m]; };
  const push = (c, op) => { const s = st(c); op.cv = cvId(c.canvas); op.clip = s.clip ? s.clip.slice() : null; op.clipU = !!s.clipU; op.hl = hitLen(); Q.frame.ops.push(op); };

  // パス
  P.beginPath = (o => function () { const s = st(this); s.pb = null; s.rectOnly = true; return o.apply(this, arguments); })(O.beginPath = P.beginPath);
  for (const k of ['moveTo', 'lineTo']) P[k] = (o => function (x, y) { const s = st(this); addPt(s, this.getTransform(), x, y); s.rectOnly = false; return o.apply(this, arguments); })(O[k] = P[k]);
  P.arcTo = (o => function (x1, y1, x2, y2) { const s = st(this), M = this.getTransform(); addPt(s, M, x1, y1); addPt(s, M, x2, y2); s.rectOnly = false; return o.apply(this, arguments); })(O.arcTo = P.arcTo);
  P.quadraticCurveTo = (o => function (a, b, x, y) { const s = st(this), M = this.getTransform(); addPt(s, M, a, b); addPt(s, M, x, y); s.rectOnly = false; return o.apply(this, arguments); })(O.quadraticCurveTo = P.quadraticCurveTo);
  P.bezierCurveTo = (o => function (a, b, c2, d, x, y) { const s = st(this), M = this.getTransform(); addPt(s, M, a, b); addPt(s, M, c2, d); addPt(s, M, x, y); s.rectOnly = false; return o.apply(this, arguments); })(O.bezierCurveTo = P.bezierCurveTo);
  P.arc = (o => function (x, y, r) { const s = st(this), M = this.getTransform(); addPt(s, M, x - r, y - r); addPt(s, M, x + r, y + r); addPt(s, M, x - r, y + r); addPt(s, M, x + r, y - r); s.rectOnly = false; return o.apply(this, arguments); })(O.arc = P.arc);
  P.ellipse = (o => function (x, y, rx2, ry) { const s = st(this), M = this.getTransform(), r = Math.max(rx2, ry); addPt(s, M, x - r, y - r); addPt(s, M, x + r, y + r); addPt(s, M, x - r, y + r); addPt(s, M, x + r, y - r); s.rectOnly = false; return o.apply(this, arguments); })(O.ellipse = P.ellipse);
  P.rect = (o => function (x, y, w, h) { const s = st(this), M = this.getTransform(); addPt(s, M, x, y); addPt(s, M, x + w, y + h); addPt(s, M, x + w, y); addPt(s, M, x, y + h); if (!isAxis(M)) s.rectOnly = false; return o.apply(this, arguments); })(O.rect = P.rect);
  if (P.roundRect) P.roundRect = (o => function (x, y, w, h) { const s = st(this), M = this.getTransform(); addPt(s, M, x, y); addPt(s, M, x + w, y + h); addPt(s, M, x + w, y); addPt(s, M, x, y + h); s.rectOnly = false; return o.apply(this, arguments); })(O.roundRect = P.roundRect);
  P.clip = (o => function (a) { const s = st(this); if (a && typeof a === 'object') s.clipU = true; else if (s.pb) s.clip = inter(s.clip, s.pb); else s.clip = [0, 0, 0, 0]; return o.apply(this, arguments); })(O.clip = P.clip);
  P.save = (o => function () { const s = st(this); s.stack.push([s.clip, s.clipU]); return o.apply(this, arguments); })(O.save = P.save);
  P.restore = (o => function () { const s = st(this); if (s.stack.length) { const v = s.stack.pop(); s.clip = v[0]; s.clipU = v[1]; } return o.apply(this, arguments); })(O.restore = P.restore);
  if (P.reset) P.reset = (o => function () { ST.delete(this); return o.apply(this, arguments); })(O.reset = P.reset);

  // 文字
  O.measureText = P.measureText;
  P.measureText = function () { Q.opCount++; if (this.canvas === Q.watch) Q.watchOps++; if (Q.rec) Q.frame.nMeasure++; return O.measureText.apply(this, arguments); };
  const textOp = (kind, o) => function (text, x, y, maxW) {
    Q.opCount++; if (this.canvas === Q.watch) Q.watchOps++;
    if (Q.rec) {
      try {
        const str = String(text);
        if (str.trim()) {
          const m = O.measureText.call(this, str), M = this.getTransform();
          let L = m.actualBoundingBoxLeft, R = m.actualBoundingBoxRight; const A = m.actualBoundingBoxAscent, D = m.actualBoundingBoxDescent;
          if (maxW != null && m.width > maxW && m.width > 0) { const k = maxW / m.width; L *= k; R *= k; }
          const b = boxOf(M, x - L, y - A, x + R, y + D);
          const fm = /(\d+(?:\.\d+)?)px/.exec(this.font), px = fm ? +fm[1] : 0, sc2 = Math.sqrt(Math.abs(M.a * M.d - M.b * M.c));
          const wm = /(^|\s)(bold|[6-9]00)(\s|$)/.exec(this.font);
          const sI = styleInfo(this, kind === 'ft' ? 'fillStyle' : 'strokeStyle');
          const op = { k: kind, s: str.slice(0, 80), b, px: px * sc2, bold: !!wm, font: this.font.slice(0, 60), st: sI, align: this.textAlign, base: this.textBaseline, sh: this.shadowBlur > 0 && (parseCol(this.shadowColor) || [0, 0, 0, 0])[3] > 0, axis: isAxis(M) };
          // 文字の下の地の色（描く直前の画素）
          if (kind === 'ft' && sI.col && sI.comp === 'source-over' && this.canvas.isConnected) {
            const s = st(this); let r = inter([0, 0, this.canvas.width, this.canvas.height], b); if (s.clip) r = inter(r, s.clip);
            const X0 = Math.floor(r[0]), Y0 = Math.floor(r[1]), X1 = Math.ceil(r[2]), Y1 = Math.ceil(r[3]);
            if (X1 > X0 && Y1 > Y0 && (X1 - X0) * (Y1 - Y0) < 400000) {
              const d = this.getImageData(X0, Y0, X1 - X0, Y1 - Y0).data, a = sI.col[3] * sI.ga, tc = sI.col, n = d.length / 4, step = Math.max(1, Math.floor(n / 1500));
              const rs = []; let sr = 0, sg = 0, sb = 0, cnt = 0;
              for (let i = 0; i < n; i += step) {
                const j = i * 4, pa = d[j + 3] / 255, br = d[j] * pa, bg2 = d[j + 1] * pa, bb = d[j + 2] * pa; // 透明な画素は黒の上とみなす
                const cr = tc[0] * a + br * (1 - a), cg = tc[1] * a + bg2 * (1 - a), cb = tc[2] * a + bb * (1 - a);
                const l1 = lum(cr, cg, cb), l2 = lum(br, bg2, bb); rs.push((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05));
                sr += br; sg += bg2; sb += bb; cnt++;
              }
              rs.sort((p, q) => p - q);
              op.cr = { med: rs[rs.length >> 1], p25: rs[rs.length >> 2], bg: [Math.round(sr / cnt), Math.round(sg / cnt), Math.round(sb / cnt)] };
            }
          }
          push(this, op);
        }
      } catch (e) { Q.frame.errs.push(String(e).slice(0, 120)); }
    }
    return o.apply(this, arguments);
  };
  P.fillText = textOp('ft', O.fillText = P.fillText);
  P.strokeText = textOp('stt', O.strokeText = P.strokeText);

  // 塗り・線・画像
  P.fillRect = (o => function (x, y, w, h) { Q.opCount++; if (this.canvas === Q.watch) Q.watchOps++; if (Q.rec) { const M = this.getTransform(); push(this, { k: 'fr', b: boxOf(M, x, y, x + w, y + h), st: styleInfo(this, 'fillStyle'), axis: isAxis(M) }); } return o.apply(this, arguments); })(O.fillRect = P.fillRect);
  P.strokeRect = (o => function (x, y, w, h) { Q.opCount++; if (this.canvas === Q.watch) Q.watchOps++; if (Q.rec) { const M = this.getTransform(), lw = this.lineWidth / 2; push(this, { k: 'sr', b: boxOf(M, x - lw, y - lw, x + w + lw, y + h + lw), st: styleInfo(this, 'strokeStyle') }); } return o.apply(this, arguments); })(O.strokeRect = P.strokeRect);
  P.clearRect = (o => function (x, y, w, h) { Q.opCount++; if (this.canvas === Q.watch) Q.watchOps++; if (Q.rec) { const M = this.getTransform(); push(this, { k: 'cr', b: boxOf(M, x, y, x + w, y + h) }); } return o.apply(this, arguments); })(O.clearRect = P.clearRect);
  P.fill = (o => function (a) { Q.opCount++; if (this.canvas === Q.watch) Q.watchOps++; if (Q.rec) { const s = st(this); if (a && typeof a === 'object') push(this, { k: 'f', b: null, p2d: true, st: styleInfo(this, 'fillStyle') }); else if (s.pb) push(this, { k: 'f', b: s.pb.slice(), rectOnly: s.rectOnly, st: styleInfo(this, 'fillStyle') }); } return o.apply(this, arguments); })(O.fill = P.fill);
  P.stroke = (o => function (a) { Q.opCount++; if (this.canvas === Q.watch) Q.watchOps++; if (Q.rec) { const s = st(this); if (s.pb && !(a && typeof a === 'object')) { const M = this.getTransform(), lw = this.lineWidth * Math.sqrt(Math.abs(M.a * M.d - M.b * M.c)) / 2, b = s.pb; push(this, { k: 's', b: [b[0] - lw, b[1] - lw, b[2] + lw, b[3] + lw], st: styleInfo(this, 'strokeStyle') }); } } return o.apply(this, arguments); })(O.stroke = P.stroke);
  P.drawImage = (o => function (img) {
    Q.opCount++; if (this.canvas === Q.watch) Q.watchOps++;
    if (Q.rec) {
      try {
        const a = arguments, iw = img.naturalWidth || img.videoWidth || img.width || 0, ih = img.naturalHeight || img.videoHeight || img.height || 0;
        let sx = 0, sy = 0, sw = iw, sh = ih, dx, dy, dw, dh;
        if (a.length >= 9) { sx = a[1]; sy = a[2]; sw = a[3]; sh = a[4]; dx = a[5]; dy = a[6]; dw = a[7]; dh = a[8]; }
        else if (a.length >= 5) { dx = a[1]; dy = a[2]; dw = a[3]; dh = a[4]; } else { dx = a[1]; dy = a[2]; dw = iw; dh = ih; }
        const M = this.getTransform(), b = boxOf(M, dx, dy, dx + dw, dy + dh);
        const src = img instanceof HTMLImageElement ? 'img:' + (img.src || '').slice(0, 30) + '…(' + (img.src || '').length + ')' : (img.constructor && img.constructor.name) + ' ' + iw + 'x' + ih + (img.id ? ' #' + img.id : '');
        push(this, { k: 'di', b, sw: Math.abs(sw), sh: Math.abs(sh), iw, ih, sm: this.imageSmoothingEnabled, smq: this.imageSmoothingQuality, ga: this.globalAlpha, comp: this.globalCompositeOperation, axis: isAxis(M), src, self: img === this.canvas });
      } catch (e) { Q.frame.errs.push(String(e).slice(0, 120)); }
    }
    return o.apply(this, arguments);
  })(O.drawImage = P.drawImage);
  P.putImageData = (o => function (d, x, y) { Q.opCount++; if (this.canvas === Q.watch) Q.watchOps++; if (Q.rec) push(this, { k: 'pi', b: [x, y, x + d.width, y + d.height], st: { col: [0, 0, 0, 1], ga: 1, comp: 'copy' } }); return o.apply(this, arguments); })(O.putImageData = P.putImageData);

  // フレームの区切り（requestAnimationFrame を包む）
  const finish = () => {
    const f = Q.frame; Q.rec = false; Q.frame = null; if (!f) return;
    if (f.noSkip0 === undefined) delete window.__lv5NoSkip; else window.__lv5NoSkip = f.noSkip0;
    const out = { ts: f.ts, ms: performance.now() - f.t0, ops: f.ops, nMeasure: f.nMeasure, errs: f.errs, canvases: [], hits: null, pt: null, sc: null };
    out.canvases = Q.cvList.map((cv, i) => { const r = cv.getBoundingClientRect(), cs = cv.isConnected ? getComputedStyle(cv) : null; return { i, id: cv.id || '', w: cv.width, h: cv.height, inDoc: cv.isConnected, disp: cs ? cs.display : 'none', vis: cs ? cs.visibility : 'hidden', z: cs ? cs.zIndex : '', rect: [r.left, r.top, r.width, r.height] }; });
    const cp = h => { const o = {}; for (const k in h) { const v = h[k]; if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') o[k] = v; } return o; };
    try { if (f.PT) out.pt = { s: f.PT.s, left: f.PT.left, W: f.PT.W, H: f.PT.H, dpr: f.PT.dpr, vis: !!(f.PT.el && f.PT.el.style.display !== 'none'), elId: f.PT.el ? cvId(f.PT.el) : -1, hits: f.PT.hits.map(cp), regions: (f.PT.regions || []).map(cp) }; } catch (e) { out.errs.push('pt ' + e); }
    try { const sc = f.sc; if (sc) out.sc = { name: sc.constructor && sc.constructor.name, hits: (sc.hits || []).map(cp), modal: sc.modal ? { kind: sc.modal.kind || '', title: String(sc.modal.title || '').slice(0, 40), rects: (sc.modal.rects || []).map(cp) } : null }; } catch (e) { out.errs.push('sc ' + e); }
    const cb = Q.armed; Q.armed = null; if (cb) cb(out);
  };
  const oRAF = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = function (cb) {
    return oRAF(function (ts) {
      Q.rafCbs++;
      if (ts !== Q.lastTs) { if (Q.tsDrew) Q.drawFrames++; Q.lastTs = ts; Q.tsDrew = false; Q.tsN++; }
      if (Q.armed && !Q.rec) {
        let PTo = null, sc = null; try { PTo = window.__tmEval ? window.__tmEval('PT') : null; } catch (e) { } try { sc = window.__game && window.__game.stack[window.__game.stack.length - 1]; } catch (e) { }
        Q.rec = true; Q.frame = { ts, t0: performance.now(), ops: [], nMeasure: 0, errs: [], PT: PTo, sc, noSkip0: window.__lv5NoSkip };
        window.__lv5NoSkip = 1; // 試合の生中継は「中身が同じなら描かない」ので、記録するフレームだけは描かせる（ゲームにある開発用の旗。描画だけに効く）
        setTimeout(finish, 0);
      }
      const c0 = Q.watchOps;
      try { return cb(ts); } finally { if (Q.watchOps !== c0) Q.tsDrew = true; }
    });
  };
  Q.arm = () => new Promise(res => { Q.armed = res; });
  // 何もしないときの計測：見えている主なキャンバス（縦が出ていれば #npbPortrait、なければ #game）に描いたフレームだけを数える
  Q.idleStart = () => { const pt = document.getElementById('npbPortrait'); Q.watch = pt && pt.style.display !== 'none' ? pt : document.getElementById('game'); Q.i0 = { t: performance.now(), r: window.__cqaRand, f: Q.drawFrames, op: Q.watchOps, all: Q.opCount, ts: Q.tsN }; };
  Q.idleEnd = () => { const n = performance.now(), i = Q.i0; const o = { sec: (n - i.t) / 1000, rand: window.__cqaRand - i.r, drawFrames: Q.drawFrames - i.f, ops: Q.watchOps - i.op, opsAll: Q.opCount - i.all, rafFrames: Q.tsN - i.ts, canvas: Q.watch ? Q.watch.id : '' }; Q.watch = null; return o; };
}

// ---------------- DOM の検査（AI戦略のダイアログ用） ----------------
function DOMQA(arg) {
  const root = document.querySelector('#npb-ai-strategy'); if (!root) return null;
  const vw = innerWidth, vh = innerHeight, out = { texts: 0, targets: 0, issues: [] };
  const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lum = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const pc = s => { const m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  // 見えている部分：祖先の overflow の枠で切った箱
  const vis = e => { const r0 = e.getBoundingClientRect(); if (r0.width < 1 || r0.height < 1) return null; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity === 0) return null;
    let l = r0.left, t = r0.top, rr = r0.right, b = r0.bottom;
    for (let x = e.parentElement; x && x !== document.documentElement; x = x.parentElement) { const c = getComputedStyle(x); if (c.overflowX !== 'visible' || c.overflowY !== 'visible') { const q = x.getBoundingClientRect(); if (c.overflowX !== 'visible') { l = Math.max(l, q.left); rr = Math.min(rr, q.right); } if (c.overflowY !== 'visible') { t = Math.max(t, q.top); b = Math.min(b, q.bottom); } } if (c.position === 'fixed') break; }
    if (rr - l < 1 || b - t < 1) return null; return { left: l, top: t, right: rr, bottom: b, width: rr - l, height: b - t, cut: rr - l < r0.width - 1 || b - t < r0.height - 1 }; };
  const bgOf = e => { let col = [255, 255, 255, 0], img = false; for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.backgroundImage && cs.backgroundImage !== 'none') img = true; const c = pc(cs.backgroundColor); if (c && c[3] > 0.95) return { c, img }; } return { c: null, img }; };
  const box = r => [r.left, r.top, r.right, r.bottom];
  // 文字
  const seen = new Set();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n.textContent.trim(); if (!t) continue; const e = n.parentElement; if (!e || seen.has(e)) continue; seen.add(e);
    const r = vis(e); if (!r) continue; if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
    out.texts++;
    const cs = getComputedStyle(e), fs2 = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 600;
    if (fs2 < arg.textMinC) out.issues.push({ check: 'text_size', sev: fs2 < arg.textMinB ? 'B' : 'C', s: t.slice(0, 40), box: box(r), msg: `文字 ${fs2.toFixed(1)}px（DOM）` });
    for (let x = e; x && x !== root.parentElement; x = x.parentElement) {
      const c2 = getComputedStyle(x);
      if ((c2.overflowX === 'hidden' || c2.overflowX === 'clip' || c2.textOverflow === 'ellipsis') && x.scrollWidth > x.clientWidth + 1 && x.clientWidth > 0) { out.issues.push({ check: 'text_clip', sev: 'B', s: t.slice(0, 40), box: box(x.getBoundingClientRect()), msg: `横に切れている（DOM：scrollWidth ${x.scrollWidth} > ${x.clientWidth}）` }); break; }
      if (x === e.parentElement) break;
    }
    const fc = pc(cs.color), bg = bgOf(e);
    if (fc && bg.c && !bg.img) {
      const a = fc[3] * (+cs.opacity || 1), comp = [0, 1, 2].map(i => fc[i] * a + bg.c[i] * (1 - a)), l1 = lum(comp), l2 = lum(bg.c), cr = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      const large = fs2 >= 24 || (bold && fs2 >= 18.66), thr = large ? 3 : 4.5;
      if (cr < thr) out.issues.push({ check: 'contrast', sev: cr < (large ? 2 : 3) ? 'B' : 'C', s: t.slice(0, 40), box: box(r), msg: `コントラスト ${cr.toFixed(2)}:1（DOM・${large ? '大' : '本文'}）` });
    } else out.contrastUnverified = (out.contrastUnverified || 0) + 1;
  }
  // 押せる所
  const tg = [...root.querySelectorAll('button,a[href],input,select,textarea,summary,[role=button],[onclick],[tabindex]:not([tabindex="-1"])')].map(e => [e, vis(e)]).filter(x => x[1] && x[1].bottom > 0 && x[1].top < vh && x[1].right > 0 && x[1].left < vw);
  out.targets = tg.length;
  for (const [e, r] of tg) {
    const m = Math.min(r.width, r.height), lab = (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 30);
    if (r.cut) { out.scrollEdge = (out.scrollEdge || 0) + 1; continue; } // スクロールの枠の端で切られて小さく見えるだけ
    if (m < arg.tap) out.issues.push({ check: 'tap_size', sev: m < arg.tapA ? 'A' : m < arg.tapB ? 'B' : 'C', s: lab, box: box(r), msg: `押せる所 ${r.width.toFixed(0)}×${r.height.toFixed(0)}px（DOM）` });
  }
  // 固定（fixed/sticky）の部品と、その下をスクロールする中身の重なりは、上の部品が勝つので数えるだけ
  const fixedOf = e => { for (let x = e; x && x !== root; x = x.parentElement) { const p = getComputedStyle(x).position; if (p === 'fixed' || p === 'sticky') return x; } return null; };
  out.overChrome = 0;
  for (let i = 0; i < tg.length; i++) for (let j = i + 1; j < tg.length; j++) {
    const a = tg[i][1], b = tg[j][1]; if (tg[i][0].contains(tg[j][0]) || tg[j][0].contains(tg[i][0])) continue;
    if (fixedOf(tg[i][0]) !== fixedOf(tg[j][0])) { const w0 = Math.min(a.right, b.right) - Math.max(a.left, b.left), h0 = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (w0 > 1 && h0 > 1) out.overChrome++; continue; }
    const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (w > 1 && h > 1) out.issues.push({ check: 'tap_overlap', sev: 'B', s: (tg[i][0].textContent || '').trim().slice(0, 20) + ' / ' + (tg[j][0].textContent || '').trim().slice(0, 20), box: [Math.max(a.left, b.left), Math.max(a.top, b.top), Math.min(a.right, b.right), Math.min(a.bottom, b.bottom)], msg: `押せる所が重なる ${w.toFixed(0)}×${h.toFixed(0)}px（DOM）` });
  }
  if (document.documentElement.scrollWidth > vw + 1) out.issues.push({ check: 'text_clip', sev: 'C', s: '', box: [0, 0, vw, 4], msg: `ページに横スクロール（${document.documentElement.scrollWidth}px > ${vw}px）（DOM）` });
  return out;
}

// ---------------- 解析（Node 側） ----------------
const area = b => b ? Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]) : 0;
const inter = (a, b) => !a ? (b ? b.slice() : null) : !b ? a.slice() : [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
const contains = (a, b, tol = 0) => a[0] - tol <= b[0] && a[1] - tol <= b[1] && a[2] + tol >= b[2] && a[3] + tol >= b[3];
const frac = v => Math.abs(v - Math.round(v));
const opAlpha = op => { if (op.k === 'di') return (op.comp === 'source-over' ? 1 : 0) * op.ga; if (!op.st) return 0; if (op.st.comp !== 'source-over' && op.st.comp !== 'copy') return 0; if (!op.st.col) return op.st.amin != null ? op.st.amin * op.st.ga : null; return op.st.col[3] * op.st.ga; };
const opAlphaMax = op => { if (!op.st) return null; if (op.st.col) return op.st.col[3] * op.st.ga; return op.st.amax != null ? op.st.amax * op.st.ga : null; };
// あとから描いて下を隠す塗り：四角（fillRect・rect だけのパス）か、角丸・円のパス（内側だけ）。不透明度 0.8 以上（下の文字は 2 割以下しか透けない）
const occBox = op => {
  if (!(op.k === 'fr' || op.k === 'f' || op.k === 'pi') || !op.vb || op.axis === false) return null;
  const a = opAlpha(op); if (a == null || a < 0.8) return null;
  if (op.k === 'f' && !op.rectOnly) { const b = op.vb, i = 0.15 * Math.min(b[2] - b[0], b[3] - b[1]); return [b[0] + i, b[1] + i, b[2] - i, b[3] - i]; }
  return op.vb;
};

function analyze(frames, ctx) {
  const F = frames[0], issues = [], stats = {};
  const add = (check, sev, msg, boxCss, extra) => issues.push(Object.assign({ check, sev, msg, box: boxCss ? boxCss.map(v => Math.round(v * 10) / 10) : null }, extra || {}));
  // 見えているキャンバス：縦のキャンバスが出ていればそれだけ、なければ #game
  const vis = F.canvases.filter(c => c.inDoc && c.disp !== 'none' && c.vis !== 'hidden' && c.rect[2] > 0 && c.rect[3] > 0 && c.rect[0] < ctx.vw && c.rect[1] < ctx.vh && c.rect[0] + c.rect[2] > 0 && c.rect[1] + c.rect[3] > 0);
  let C = vis.find(c => c.id === 'npbPortrait') || vis.find(c => c.id === 'game') || vis.sort((a, b) => b.rect[2] * b.rect[3] - a.rect[2] * a.rect[3])[0];
  if (!C) return { issues, stats: { note: '見えているキャンバスなし' } };
  const portrait = C.id === 'npbPortrait';
  const kx = C.rect[2] / C.w, ky = C.rect[3] / C.h; // device → CSS
  const toCss = b => [C.rect[0] + b[0] * kx, C.rect[1] + b[1] * ky, C.rect[0] + b[2] * kx, C.rect[1] + b[3] * ky];
  const cvBox = [0, 0, C.w, C.h];
  let colBox = cvBox; if (portrait && F.pt) { const d = F.pt.dpr, s = F.pt.s; colBox = [d * F.pt.left, 0, d * (F.pt.left + s * F.pt.W), C.h]; }
  const A = area(colBox);
  stats.canvas = { id: C.id, backing: [C.w, C.h], css: [Math.round(C.rect[2]), Math.round(C.rect[3])], portrait };
  // ---- (5a) キャンバスの解像度 ----
  const rx = C.w / (C.rect[2] * ctx.dpr), ry = C.h / (C.rect[3] * ctx.dpr); stats.canvas.backingRatio = +Math.min(rx, ry).toFixed(3);
  if (Math.min(rx, ry) < 0.98) add('pixel', Math.min(rx, ry) < 0.9 ? 'B' : 'C', `キャンバスの画素が足りない：${C.w}×${C.h} を CSS ${Math.round(C.rect[2])}×${Math.round(C.rect[3])}×dpr${ctx.dpr} に引きのばす（比 ${Math.min(rx, ry).toFixed(2)}）→ 全体がにじむ`, [C.rect[0], C.rect[1], C.rect[0] + C.rect[2], C.rect[1] + C.rect[3]], { sub: 'backing' });
  else if (Math.max(rx, ry) > 1.02) add('pixel', 'D', `キャンバスの画素が CSS×dpr より多い：${C.w}×${C.h} を ${Math.round(C.rect[2])}×${Math.round(C.rect[3])} に縮めて表示（比 ${Math.max(rx, ry).toFixed(2)}）→ 細い線・小さい文字が少しぼける`, [C.rect[0], C.rect[1], C.rect[0] + C.rect[2], C.rect[1] + C.rect[3]], { sub: 'backing' });

  const ops = F.ops.filter(o => o.cv === C.i);
  stats.ops = ops.length; stats.measureText = F.nMeasure; stats.frameMs = +F.ms.toFixed(1);
  // ---- 層：画面の大部分をおおう塗り（不透明度 0.35 以上）で区切る。最後の層だけを文字・押せる所の検査に使う ----
  let layer = 0; const visBox = o => { if (!o.b) return null; let b = inter(o.b, colBox); if (o.clip) b = inter(b, o.clip); return area(b) > 0 ? b : null; };
  for (const o of ops) { o.vb = visBox(o); if ((o.k === 'fr' || o.k === 'f' || o.k === 'di' || o.k === 'pi') && o.vb && area(o.vb) >= TH.layerCover * A) { const a = opAlpha(o); if (a != null && a >= TH.layerAlpha) layer++; } o.layer = layer; }
  const topLayer = layer; const firstTop = ops.findIndex(o => o.layer === topLayer);
  stats.layers = topLayer;
  // 覆われたか（あとから不透明の四角が完全におおう）
  const occ = []; ops.forEach((o, i) => { const ob = occBox(o); if (ob) occ.push([i, ob]); });
  const hiddenBy = (i, b) => { for (const [j, ob] of occ) if (j > i && contains(ob, b, 0.5)) return j; return -1; };
  // ---- 文字 ----
  const regionsDev = portrait && F.pt ? F.pt.regions.map(r => { const d = F.pt.dpr, s = F.pt.s; return [d * (F.pt.left + s * r.x), d * s * r.y, d * (F.pt.left + s * (r.x + r.w)), d * s * (r.y + r.h)]; }) : [];
  const isScrollClip = cl => cl && regionsDev.some(r => Math.abs(r[0] - cl[0]) < 2 && Math.abs(r[1] - cl[1]) < 2 && Math.abs(r[2] - cl[2]) < 2 && Math.abs(r[3] - cl[3]) < 2);
  // 動いている文字（2つのフレームで同じ文字列の位置がちがう）
  const moving = new Set();
  if (frames[1]) { const pos2 = new Map(); for (const o of frames[1].ops) if (o.cv === C.i && o.k === 'ft') { const k = o.s; if (!pos2.has(k)) pos2.set(k, []); pos2.get(k).push(o.b); } for (const o of ops) if (o.k === 'ft') { const l = pos2.get(o.s); if (l && !l.some(b => Math.abs(b[0] - o.b[0]) < 0.5 && Math.abs(b[1] - o.b[1]) < 0.5)) moving.add(o.s); } }
  const texts = [];
  ops.forEach((o, i) => {
    if (o.k !== 'ft') return;
    // 影のための重ね描き（すぐ後に同じ文字列を 3px 以内に描く）は検査しない
    const nx = ops.slice(i + 1, i + 4).find(q => q.k === 'ft');
    if (nx && nx.s === o.s && Math.abs(nx.b[0] - o.b[0]) <= 3 && Math.abs(nx.b[1] - o.b[1]) <= 3 && (nx.b[0] !== o.b[0] || nx.b[1] !== o.b[1])) return;
    o.idx = i; texts.push(o);
  });
  stats.texts = texts.length;
  const live = [];
  let hiddenTexts = 0, culled = 0, underLayer = 0;
  for (const o of texts) {
    if (!o.vb) { culled++; continue; }
    if (o.layer < topLayer) { underLayer++; continue; }
    if (hiddenBy(o.idx, o.vb) >= 0) { hiddenTexts++; continue; }
    live.push(o);
  }
  Object.assign(stats, { textsChecked: live.length, textsCulled: culled, textsUnderOverlay: underLayer, textsHidden: hiddenTexts });
  const devPerCss = 1 / kx; let decoN = 0;
  for (const o of live) {
    const cssPx = o.px * kx, h = o.b[3] - o.b[1], w = o.b[2] - o.b[0];
    let lim = inter(cvBox, colBox); if (o.clip) lim = inter(lim, o.clip);
    const cutL = Math.max(0, lim[0] - o.b[0]), cutR = Math.max(0, o.b[2] - lim[2]), cutT = Math.max(0, lim[1] - o.b[1]), cutB = Math.max(0, o.b[3] - lim[3]);
    const hcut = cutL + cutR, vcut = cutT + cutB;
    // 同じ切り取りの枠の中で、ほかの文字が枠の外（同じ向き）まで続いていれば、すべらせる列（スクロール）とみなす
    const sameClip = q => q !== o && q.k === 'ft' && q.clip && o.clip && Math.abs(q.clip[0] - o.clip[0]) < 0.5 && Math.abs(q.clip[1] - o.clip[1]) < 0.5 && Math.abs(q.clip[2] - o.clip[2]) < 0.5 && Math.abs(q.clip[3] - o.clip[3]) < 0.5;
    const strip = (dir) => o.clip && texts.some(q => sameClip(q) && (dir === 'h' ? (q.b[0] >= o.clip[2] - 1 || q.b[2] <= o.clip[0] + 1) : (q.b[1] >= o.clip[3] - 1 || q.b[3] <= o.clip[1] + 1)));
    // (1) 切れ
    if (hcut > 1.5 * devPerCss) {
      const byEdge = !o.clip || (o.clip && (o.b[0] < colBox[0] || o.b[2] > colBox[2]));
      if (moving.has(o.s)) add('text_clip', 'D', `動く文字が切り取りで切れる（流れる帯など）「${o.s}」`, toCss(o.b), { s: o.s, sub: 'moving' });
      else if (strip('h')) add('text_clip', 'D', `横にすべらせる列の端で文字が切れる（続きが枠の外にある）「${o.s}」`, toCss(o.vb), { s: o.s, sub: 'strip' });
      else add('text_clip', hcut > 0.25 * w ? 'B' : 'C', `文字が横に切れる（${byEdge ? '画面の端' : '切り取りの枠'}で ${(hcut * kx).toFixed(1)}px）「${o.s}」`, toCss(o.b), { s: o.s, sub: byEdge ? 'edge' : 'clip' });
    } else if (vcut > 0.25 * h && !isScrollClip(o.clip) && !strip('v')) add('text_clip', 'C', `文字が縦に切れる（${(vcut * kx).toFixed(1)}px・スクロールの枠ではない）「${o.s}」`, toCss(o.b), { s: o.s, sub: 'vertical' });
    // (1b) 入れ物のパネルからはみ出す
    const ta = area(o.b), cx = (o.b[0] + o.b[2]) / 2, cy = (o.b[1] + o.b[3]) / 2;
    let best = null;
    for (let j = o.idx - 1; j >= firstTop; j--) {
      const p = ops[j]; if (!(p.k === 'fr' || p.k === 'f') || !p.b || p.layer !== topLayer) continue;
      const pa = area(p.b); if (pa < 1.3 * ta || pa >= 0.6 * A || (p.b[3] - p.b[1]) < 0.9 * h) continue;
      const a = opAlphaMax(p); if (a == null || a < 0.1) continue;
      if (cx < p.b[0] || cx > p.b[2] || cy < p.b[1] || cy > p.b[3]) continue;
      // 文字の起点（左寄せなら左端・右寄せなら右端・中央なら中心）がパネルの中にあること
      const al = o.align === 'right' || o.align === 'end' ? o.b[2] : o.align === 'center' ? cx : o.b[0];
      if (al < p.b[0] - devPerCss || al > p.b[2] + devPerCss) continue;
      if (!best || pa < area(best.b)) best = p;
    }
    if (best) { const ov = Math.max(0, best.b[0] - o.b[0]) + Math.max(0, o.b[2] - best.b[2]); if (ov > 2 * devPerCss && hcut <= 1.5 * devPerCss) add('text_overflow', 'C', `文字がパネルの横からはみ出す（${(ov * kx).toFixed(1)}px）「${o.s}」`, toCss(o.b), { s: o.s, panel: toCss(best.b).map(Math.round) }); }
    // (7) 大きさ
    if (cssPx < TH.textMinC) add('text_size', cssPx < TH.textMinB ? 'B' : 'C', `文字 ${cssPx.toFixed(1)}px（CSS）「${o.s}」`, toCss(o.vb), { s: o.s, px: +cssPx.toFixed(2) });
    // (6) コントラスト
    if (o.cr && o.st.col[3] * o.st.ga < 0.25 && cssPx >= 24) decoN++; // 大きくうすい文字（透かしの背番号など）は飾りとして数えるだけ
    else if (o.cr) {
      const large = cssPx >= 24 || (o.bold && cssPx >= 18.66), thr = large ? 3 : 4.5, cr = o.cr.med;
      if (cr < thr) add('contrast', cr < (large ? 2 : 3) ? 'B' : 'C', `コントラスト ${cr.toFixed(2)}:1（${large ? '大きい文字 3' : '本文 4.5'} 未満）文字 rgba(${o.st.col.slice(0, 3).join(',')},${(o.st.col[3] * o.st.ga).toFixed(2)}) 地 rgb(${o.cr.bg.join(',')})${o.sh ? '・影あり' : ''}「${o.s}」`, toCss(o.vb), { s: o.s, ratio: +cr.toFixed(2) });
    }
  }
  stats.contrastUnverified = live.filter(o => !o.cr).length; stats.decorativeTexts = decoN;
  // (2) 文字の重なり
  let nOv = 0, ovOcc = 0;
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    const a = live[i], b = live[j]; if (a.s.trim() === b.s.trim()) continue;
    const I = inter(a.vb, b.vb), ia = area(I); if (ia <= 0) continue;
    // 先に描いた文字の重なる部分を、そのあと（後の文字より前）に描いた不透明の塗りが隠していれば、見た目は重ならない（浮いたボタンの下の文字など）
    const lo = Math.min(a.idx, b.idx), hi = Math.max(a.idx, b.idx);
    if (occ.some(([j, ob]) => j > lo && j < hi && contains(ob, I, 0.5))) { ovOcc++; continue; }
    if (ia > TH.overlapFrac * Math.min(area(a.vb), area(b.vb))) { nOv++; if (nOv <= 60) add('text_overlap', 'B', `文字が重なる（小さい方の ${Math.round(100 * ia / Math.min(area(a.vb), area(b.vb)))}%）「${a.s}」×「${b.s}」`, toCss(I), { s: a.s + ' × ' + b.s }); }
  }
  if (nOv > 60) add('text_overlap', 'B', `ほかに ${nOv - 60} 組の重なり（一覧は先頭 60 組だけ）`, null);
  stats.textOverlapOccluded = ovOcc;
  // (3) 重ね塗り
  const cell = TH.cellCss * devPerCss, gx = Math.ceil(C.w / cell), gy = Math.ceil(C.h / cell), grid = new Uint16Array(gx * gy);
  let fills = 0;
  for (const o of ops) {
    if (!(o.k === 'fr' || o.k === 'f' || o.k === 'di' || o.k === 'pi' || o.k === 'cr') || !o.vb) continue; fills++;
    const x0 = Math.max(0, Math.ceil(o.vb[0] / cell - 0.5)), x1 = Math.min(gx - 1, Math.floor(o.vb[2] / cell - 0.5)), y0 = Math.max(0, Math.ceil(o.vb[1] / cell - 0.5)), y1 = Math.min(gy - 1, Math.floor(o.vb[3] / cell - 0.5));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) grid[y * gx + x]++;
  }
  let maxD = 0, over = 0, cellsIn = 0;
  const cg = [Math.floor(colBox[0] / cell), Math.ceil(colBox[2] / cell)];
  for (let y = 0; y < gy; y++) for (let x = cg[0]; x < Math.min(gx, cg[1]); x++) { const v = grid[y * gx + x]; cellsIn++; if (v > maxD) maxD = v; if (v > TH.overdrawN) over++; }
  const overPct = cellsIn ? 100 * over / cellsIn : 0;
  Object.assign(stats, { fills, overdrawMax: maxD, overdrawPct: +overPct.toFixed(1) });
  if (overPct > TH.overdrawPctD) {
    // いちばん深い所に枠
    let bi = 0; for (let k = 0; k < grid.length; k++) if (grid[k] > grid[bi]) bi = k; const bx = bi % gx, by = Math.floor(bi / gx);
    add('overdraw', 'D', `同じ所を ${TH.overdrawN} 回より多く塗る面積が ${overPct.toFixed(1)}%（最大 ${maxD} 回／フレーム・塗り ${fills} 回）`, toCss([bx * cell, by * cell, (bx + 1) * cell, (by + 1) * cell]));
  }
  let hiddenPanels = 0; const hpList = [];
  ops.forEach((o, i) => { if (!(o.k === 'fr' || o.k === 'f') || !o.vb || o.layer !== topLayer) return; const a = area(o.vb); if (a < 0.01 * A || a >= TH.layerCover * A) return; if (hiddenBy(i, o.vb) >= 0) { hiddenPanels++; if (hpList.length < 5) hpList.push(o.vb); } });
  stats.hiddenPanels = hiddenPanels; stats.hiddenTexts = hiddenTexts;
  if (hiddenPanels) add('overdraw', 'D', `あとから不透明の四角で完全に隠れるパネル ${hiddenPanels} 枚（描いても見えない）`, toCss(hpList[0]), { sub: 'hidden' });
  if (hiddenTexts) add('overdraw', 'D', `あとから不透明の四角で完全に隠れる文字 ${hiddenTexts} 個`, null, { sub: 'hiddenText' });
  // (5b) 画像・細い線
  let diN = 0, fracDi = 0, frN = 0, frFrac = 0; const thin = [];
  for (const o of ops) {
    if (o.k === 'di' && o.vb && o.layer === topLayer && o.sw > 0 && o.sh > 0) {
      diN++; const sx = (o.b[2] - o.b[0]) / o.sw, sy = (o.b[3] - o.b[1]) / o.sh, sc = Math.min(sx, sy);
      if (!o.sm) {
        if (sc > 1.01 && (frac(sx) > 0.05 || frac(sy) > 0.05)) add('pixel', 'C', `ドット絵の拡大率が整数でない（×${sx.toFixed(2)}・×${sy.toFixed(2)}）→ ドットの大きさがそろわない ${o.src}`, toCss(o.vb), { sub: 'uneven' });
        if (sc >= 1 && (frac(o.b[0]) > 0.01 || frac(o.b[1]) > 0.01)) fracDi++;
      } else if (sc >= 1.5 && !o.self) add('pixel', o.sw <= 256 && o.sh <= 256 ? 'C' : 'D', `画像を smoothing ありで ×${sc.toFixed(2)} に拡大 → にじむ（元 ${o.sw}×${o.sh}）${o.src}`, toCss(o.vb), { sub: 'blur' });
    }
    if (o.k === 'fr' && o.vb && o.axis && o.layer === topLayer) {
      frN++; const fx = frac(o.b[0]) > 0.01 || frac(o.b[1]) > 0.01 || frac(o.b[2]) > 0.01 || frac(o.b[3]) > 0.01; if (fx) frFrac++;
      const w = o.b[2] - o.b[0], h = o.b[3] - o.b[1];
      if (fx && (w <= 3 * ctx.dpr || h <= 3 * ctx.dpr) && Math.max(w, h) >= 6) thin.push(o.vb);
    }
  }
  Object.assign(stats, { drawImage: diN, drawImageFracPos: fracDi, fillRect: frN, fillRectFrac: frFrac, thinFracLines: thin.length });
  if (fracDi) add('pixel', 'D', `ドット絵（smoothing なし）を整数でない画素の位置に ${fracDi} 回描く → 動くとちらつく`, null, { sub: 'fracpos' });
  if (thin.length) add('pixel', 'D', `細い線（3px 以下）の端が画素の途中 ${thin.length} 本 → にじむ（例に枠。全 fillRect ${frN} 回のうち ${frFrac} 回が整数でない座標）`, toCss(thin[0]), { sub: 'thin', more: thin.slice(1, 8).map(b => toCss(b).map(Math.round)) });
  // (4) 押せる所
  let hits = [], hsrc = '';
  const minHl = k => { let m = Infinity; for (const o of ops) if (o.layer === topLayer && o.hl && o.hl[k] >= 0) m = Math.min(m, o.hl[k]); return m === Infinity ? 0 : m; };
  if (portrait && F.pt) {
    const start = Math.max(0, minHl(0));
    // 登録した直後の描画の切り取りの枠から、スクロールの中の当たり判定かを決める
    const ctxOf = i => { const o = ops.find(q => q.hl && q.hl[0] > i && q.layer === topLayer); return o && isScrollClip(o.clip) ? o.clip : null; };
    const regCss = regionsDev.map(toCss);
    hits = F.pt.hits.map((h, i) => { const x = F.pt.left + h.x * F.pt.s, y = h.y * F.pt.s, w = h.w * F.pt.s, hh = h.h * F.pt.s, sc = ctxOf(i);
      const edge = !!sc && regCss.some(r => x >= r[0] - 1 && x + w <= r[2] + 1 && (Math.abs(y - r[1]) < 0.6 || Math.abs(y + hh - r[3]) < 0.6));
      return { i, x, y, w, h: hh, under: i < start, scroll: sc ? sc.map(v => Math.round(v)).join(',') : '', edge, raw: h }; });
    hsrc = `PT.hits（${F.pt.hits.length} 個・うち下の層 ${start}）`;
  } else if (F.sc) {
    const k = C.rect[2] / 640; const m = F.sc.modal;
    if (m && m.rects && m.rects.length) { hits = m.rects.map((h, i) => ({ i, x: C.rect[0] + h.x * k, y: C.rect[1] + h.y * k, w: h.w * k, h: h.h * k, raw: h })); hsrc = `modal.rects（${m.rects.length} 個）`; }
    else { const start = Math.max(0, minHl(1)); hits = F.sc.hits.map((h, i) => ({ i, x: C.rect[0] + h.x * k, y: C.rect[1] + h.y * k, w: h.w * k, h: h.h * k, under: i < start, raw: h })); hsrc = `${F.sc.name}.hits（${F.sc.hits.length} 個）`; }
  }
  const view = portrait ? toCss(colBox) : [Math.max(0, C.rect[0]), Math.max(0, C.rect[1]), Math.min(ctx.vw, C.rect[0] + C.rect[2]), Math.min(ctx.vh, C.rect[1] + C.rect[3])];
  const label = hb => { const t = live.filter(o => { const b = toCss(o.vb), x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2; return x >= hb[0] && x <= hb[2] && y >= hb[1] && y <= hb[3]; }).map(o => o.s); return t.slice(0, 2).join('／') || '(文字なし)'; };
  const act = hits.filter(h => !h.under && h.w > 0.5 && h.h > 0.5);
  const thr = portrait ? TH.tapPortrait : TH.tapLandscape;
  let offN = 0, small = 0, edgeN = 0;
  for (const h of act) {
    h.b = [h.x, h.y, h.x + h.w, h.y + h.h]; const vb = inter(h.b, view), va = area(vb);
    if (va <= 0) { offN++; h.off = true; continue; }
    if (va < area(h.b) - 4 * Math.max(h.w, h.h)) { const vw2 = vb[2] - vb[0], vh2 = vb[3] - vb[1]; if (Math.min(vw2, vh2) < thr) add('tap_offscreen', 'C', `押せる所が画面の外にはみ出す（見えている部分 ${vw2.toFixed(0)}×${vh2.toFixed(0)}px）${label(h.b)}`, vb, { s: label(h.b) }); }
    const m = Math.min(h.w, h.h);
    if (h.edge) { edgeN++; continue; } // スクロールの枠の端で切られて小さく見えるだけ
    if (m < thr) { small++; add('tap_size', m < TH.tapA ? 'A' : m < TH.tapB ? 'B' : 'C', `押せる所 ${h.w.toFixed(0)}×${h.h.toFixed(0)}px（${thr}px 未満）${label(h.b)}`, h.b, { s: label(h.b), w: +h.w.toFixed(1), h: +h.h.toFixed(1) }); }
  }
  let nested = 0, hov = 0, chromeOcc = 0;
  const on = act.filter(h => !h.off);
  for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) {
    const a = on[i], b = on[j], I = inter(a.b, b.b), ia = area(I); if (ia <= 1) continue;
    if (contains(a.b, b.b, 1) || contains(b.b, a.b, 1)) { nested++; continue; }
    if ((a.scroll || '') !== (b.scroll || '')) { chromeOcc++; continue; } // スクロールの中身と、その上に固定した部品（後から登録した方が勝つ）
    if (ia >= 0.1 * Math.min(area(a.b), area(b.b))) { hov++; if (hov <= 30) add('tap_overlap', 'B', `押せる所が一部だけ重なる（${(I[2] - I[0]).toFixed(0)}×${(I[3] - I[1]).toFixed(0)}px）${label(a.b)} × ${label(b.b)}`, I); }
  }
  Object.assign(stats, { hitSource: hsrc, hits: hits.length, hitsActive: act.length, hitsOffscreen: offN, hitsSmall: small, hitsNested: nested, hitsOverlap: hov, hitsOverChrome: chromeOcc, hitsScrollEdge: edgeN, tapThreshold: thr });
  if (offN) add('tap_offscreen', 'D', `押せる所 ${offN} 個が完全に画面の外（横にすべらせる列などなら問題なし）`, null, { sub: 'full' });
  stats.recordErrs = F.errs.slice(0, 5);
  return { issues, stats };
}

// ---------------- 起動・画面の移動（design/phase0/cap_baseline.js・phase05/cap_before2.js と同じ入口） ----------------
let browser = null;
async function openPage(vp) {
  if (!browser) browser = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: DPR });
  const p = await ctx.newPage(); p.setDefaultTimeout(120000);
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 300)));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
  await p.addInitScript(INIT);
  await p.goto('file://' + FILE, { waitUntil: 'load', timeout: 300000 });
  await p.waitForTimeout(2500);
  const W = ms => p.waitForTimeout(ms || 600);
  const ev = (fn, arg) => Promise.race([p.evaluate(fn, arg), new Promise(res => setTimeout(() => res('TIMEOUT'), 20000))]);
  const H = {
    p, ctx, errs, W, ev,
    load: async txt => { await p.evaluate(j => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } window.__cqaReseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, txt); await W(3000); },
    clear: () => p.evaluate(() => { const G = window.__game; while (G.stack.length > 1 && G.stack.at(-1).constructor.name !== 'NpbScene') G.stack.pop(); const sc = G.stack[G.stack.length - 1]; const d = document.querySelector('#npb-ai-strategy'); if (d) { try { d.close(); } catch (e) { } d.remove(); } if (sc.modal && sc.endModal) { try { sc.endModal(-1); } catch (e) { } } sc.modal = null; if (sc.queue) sc.queue.length = 0; sc.busy = 0; G.morningNotes = []; try { const PT = window.__tmEval('PT'); PT.art = null; PT.snsOpen = null; } catch (e) { } }),
    setTab: id => p.evaluate(id => { const G = window.__game, sc = G.stack[G.stack.length - 1]; const k = window.__tmEval('TABS').findIndex(t => t.id === id); if (k < 0) return 'notab'; sc.modal = null; sc.setTab(k); return true; }, id),
    ids: () => p.evaluate(() => { const N = window.__tmEval('CUR_N'), t = N.mgr.team, T = N.L.teams[t], P = id => N.L.players[id]; const bat = T.bat.find(id => P(id).pos !== 'C' && P(id).pos !== 'P') || T.bat[0]; const c = T.bat.find(id => P(id).pos === 'C'); return { bat, c, nb: P(bat).n, nc: c && P(c).n }; }),
    card: (id, pg) => p.evaluate(([id, pg]) => { const sc = window.__game.stack.at(-1); sc.modal = null; const N = window.__tmEval('CUR_N'); sc.card(N.L.players[id]); const m = sc.modal; if (m) { m.pg = pg; m.ys = 0; } window.__tmEval('PT').scroll['m:card:' + pg] = 0; return !!m; }, [id, pg]),
    openAI: () => p.evaluate(async () => { const d0 = document.querySelector('#npb-ai-strategy'); if (d0) d0.remove(); const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; ev('finalCenter')(sc, ev('CUR_N'), 'home', {}); await new Promise(r => setTimeout(r, 500)); return !!document.querySelector('#npb-ai-strategy'); }),
    aiCard: t => p.evaluate(t => { const d = document.querySelector('#npb-ai-strategy'); if (!d) return 'no dialog'; const bs = [...d.querySelectorAll('button')].filter(x => x.closest('main')); const b = bs.find(x => ((x.querySelector('strong') || {}).textContent || '').trim() === t) || bs.find(x => (x.textContent || '').includes(t)); if (!b) return 'no card ' + t; b.click(); return true; }, t),
    pcard: i => p.evaluate(i => { const c = document.querySelectorAll('#npb-ai-strategy .aiui-pcard')[i]; if (c) { c.click(); return true; } return 'no pcard'; }, i),
    modalInfo: () => p.evaluate(() => { const sc = window.__game.stack.at(-1); const m = sc.modal; if (!m) return null; const items = (m.items || []).map(i => i && (i.label || i)).slice(0, 12); return { kind: m.kind, title: String(m.title || ''), items }; }),
  };
  return H;
}

// 1つの画面を測る：2フレームを記録 → 何もしないで 2 秒（描きなおし・乱数）→ 写真 → 解析 → 枠つきの写真
async function measure(H, vp, name, RES) {
  const tag = `${name}_${vp.w}x${vp.h}`; const rec = { screen: name, viewport: `${vp.w}x${vp.h}`, dpr: DPR, tag };
  try {
    await H.W(900);
    const dialog = await H.p.evaluate(() => !!document.querySelector('#npb-ai-strategy'));
    // 描画の命令が1つもないフレーム（更新の刻みが無く描かなかった rAF）なら、取りなおす（最大 6 回）
    const grab = async () => { let f = null; for (let k = 0; k < 6; k++) { f = await H.ev(() => window.__cqa.arm()); if (f && f !== 'TIMEOUT' && f.ops.some(o => { const c = f.canvases[o.cv]; return c && c.inDoc && c.disp !== 'none'; })) return f; await H.W(50); } return f; };
    const f1 = await grab(); await H.W(300); const f2 = await grab();
    await H.p.evaluate(() => window.__cqa.idleStart()); await H.W(2000); const idle = await H.p.evaluate(() => window.__cqa.idleEnd());
    await H.p.screenshot({ path: path.join(OUT, tag + '.png') });
    let res;
    if (dialog) {
      const d = await H.p.evaluate(DOMQA, { textMinC: TH.textMinC, textMinB: TH.textMinB, tap: vp.w < vp.h ? TH.tapPortrait : TH.tapLandscape, tapA: TH.tapA, tapB: TH.tapB });
      res = { issues: (d ? d.issues : []), stats: { mode: 'DOM（AI戦略のダイアログ）', texts: d && d.texts, targets: d && d.targets, contrastUnverified: d && d.contrastUnverified, overChrome: d && d.overChrome, scrollEdge: d && d.scrollEdge } };
    } else if (f1 === 'TIMEOUT' || !f1) res = { issues: [], stats: { note: 'フレームが記録できなかった（描かれていない）' } };
    else res = analyze([f1, f2 && f2 !== 'TIMEOUT' ? f2 : null], { vw: vp.w, vh: vp.h, dpr: DPR });
    // (8) 何もしないとき
    const fps = idle.drawFrames / idle.sec, rps = idle.rand / idle.sec;
    res.stats.idle = { canvas: idle.canvas, sec: +idle.sec.toFixed(2), drawFps: +fps.toFixed(1), rafFps: +(idle.rafFrames / idle.sec).toFixed(1), opsPerSec: Math.round(idle.ops / idle.sec), opsAllCanvasPerSec: Math.round(idle.opsAll / idle.sec), mathRandomPerSec: +rps.toFixed(1) };
    if (idle.rand > 0) res.issues.push({ check: 'idle', sev: 'C', msg: `何もしていないのに Math.random を ${idle.rand} 回（${rps.toFixed(1)} 回／秒）引く（画面の処理がゲームと同じ乱数を消費する恐れ。試合への影響は state_hash.js で確認）`, box: null, sub: 'random' });
    if (fps >= TH.idleFpsD) res.issues.push({ check: 'idle', sev: 'D', msg: `何もしていないのに #${idle.canvas} を毎秒 ${fps.toFixed(1)} 回描きなおす（rAF ${(idle.rafFrames / idle.sec).toFixed(1)} 回／秒のうち。${Math.round(idle.ops / idle.sec)} 命令／秒）`, box: null, sub: 'redraw' });
    Object.assign(rec, res);
    // 枠つきの写真
    const boxes = res.issues.filter(i => i.box).map((i, k) => ({ b: i.box, sev: i.sev, n: k + 1 }));
    if (boxes.length) {
      await H.p.evaluate(bx => { const col = { A: '#ff0033', B: '#ff8800', C: '#ffe600', D: '#00d5ff' }; const root = document.createElement('div'); root.id = '__cqaOverlay'; root.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483647'; for (const x of bx) { const d = document.createElement('div'); const [x0, y0, x1, y1] = x.b; d.style.cssText = `position:absolute;left:${x0 - 1}px;top:${y0 - 1}px;width:${Math.max(2, x1 - x0)}px;height:${Math.max(2, y1 - y0)}px;outline:2px solid ${col[x.sev]};box-sizing:border-box`; const t = document.createElement('span'); t.textContent = x.sev + x.n; t.style.cssText = `position:absolute;left:0;top:-11px;font:bold 9px monospace;color:#000;background:${col[x.sev]};padding:0 2px;line-height:10px`; d.appendChild(t); root.appendChild(d); } const dlg = document.querySelector('dialog[open]'); (dlg || document.body).appendChild(root); }, boxes.slice(0, 150));
      await H.p.screenshot({ path: path.join(OUT, tag + '_qa.png') });
      await H.p.evaluate(() => { const e = document.getElementById('__cqaOverlay'); if (e) e.remove(); });
      rec.annotated = tag + '_qa.png';
    }
    rec.png = tag + '.png';
  } catch (e) { rec.error = String(e).slice(0, 300); }
  RES.push(rec);
  const c = {}; for (const i of rec.issues || []) c[i.check + ':' + i.sev] = (c[i.check + ':' + i.sev] || 0) + 1;
  console.log(el(), 'measured', tag, rec.error || JSON.stringify(c));
}

async function runViewport(vp, RES, txt) {
  const H = await openPage(vp);
  const portrait = vp.h > vp.w * 1.05;
  try {
    await H.load(txt); await H.clear();
    const ids = await H.ids();
    for (const name of SCREENS) {
      try {
        if (name === 'home') { await H.clear(); await H.setTab('home'); await H.W(600); await measure(H, vp, 'home', RES); }
        else if (name === 'schedule') {
          await H.clear(); await H.setTab('home');
          const r = await H.ev(portrait ? (() => { const ev = window.__tmEval, G = window.__game, sc = G.stack.at(-1), N = G.state.npb; const it = ev('ptNavItems')(sc, N).find(i => i.id === '@sched'); if (!it) return 'no @sched'; it.fn(); return true; }) : (() => { const ev = window.__tmEval, G = window.__game, sc = G.stack.at(-1); ev('scPage')(sc, G.state.npb); return true; }));
          if (r !== true) RES.push({ screen: 'schedule', viewport: `${vp.w}x${vp.h}`, error: 'navigation: ' + r }); else { await H.W(900); await measure(H, vp, 'schedule', RES); }
        } else if (name === 'card') { await H.clear(); await H.setTab('home'); await H.card(ids.bat, 0); await H.W(600); await measure(H, vp, 'card', RES); }
        else if (name === 'catcher') {
          await H.clear(); await H.openAI(); let r = await H.aiCard('捕手リード'); await H.W(900);
          if (r !== true) RES.push({ screen: 'catcher', viewport: `${vp.w}x${vp.h}`, error: String(r) }); else {
            await measure(H, vp, 'catcher_list', RES);
            r = await H.pcard(0); await H.W(1000); if (r === true) await measure(H, vp, 'catcher_detail', RES);
          }
          await H.clear();
        } else if (name === 'live') await live(H, vp, RES);
        // ---- P7 で足した画面（物理エンジン〈試験版〉）。この写しだけ（スキルの元の canvas_qa.js は変えていない） ----
        else if (name === 'menu') { await H.clear(); await H.setTab('home'); await H.p.evaluate(() => window.__tmEval('soloMenu')(window.__game.stack.at(-1))); await H.W(1500); await measure(H, vp, 'menu', RES); await H.clear(); }
        else if (name === 'p7menu') {
          await H.clear(); await H.setTab('home');
          const has = await H.p.evaluate(() => !!(window.__bp7ui && window.__bp7ui.menu));
          if (!has) { for (const nm of ['p7menu', 'p7confirm', 'p7yesno']) RES.push({ screen: nm, viewport: `${vp.w}x${vp.h}`, tag: `${nm}_${vp.w}x${vp.h}`, issues: [], stats: {}, note: 'この版には物理エンジンの画面がない（P7 より前）' }); }
          else { await H.p.evaluate(() => { const sc = window.__game.stack.at(-1); window.__p7m = window.__bp7ui.menu(sc, window.__game.state.npb); }); await H.W(1200); await measure(H, vp, 'p7menu', RES);
            // 確認の窓：いまのモードと違うモードを選ぶ（同じモードだと「いまも …」で選択にもどり、窓が出ない。live・livep7 のあとは physics-v1 なので shadow を選ぶ）
            await H.p.evaluate(() => { const N = window.__game.state.npb, m = window.__bp2.modeOf(N).mode; window.__game.stack.at(-1).endModal(m === 'physics-v1' ? 1 : 2); }); await H.W(1200); await measure(H, vp, 'p7confirm', RES);
            // 窓をとじる → 「… にしますか」（する・やめる）を測る → 「やめる」でモードを変えずにもどる
            await H.p.evaluate(() => window.__game.stack.at(-1).endModal(0)); await H.W(1200); await measure(H, vp, 'p7yesno', RES);
            await H.p.evaluate(() => window.__game.stack.at(-1).endModal(1)); await H.W(800); }
          await H.clear();
        } else if (name === 'p7ana') {
          await H.clear(); await H.setTab('home');
          const has = await H.p.evaluate(() => !!(window.__bp7ui && window.__bp7ui.analysis));
          if (!has) { for (let k = 0; k < 4; k++) RES.push({ screen: 'p7ana' + k, viewport: `${vp.w}x${vp.h}`, tag: `p7ana${k}_${vp.w}x${vp.h}`, issues: [], stats: {}, note: 'この版には物理の分析の画面がない（P7 より前）' }); } // after と同じ名前（p7ana0〜3）の印にする
          else {
            await H.p.evaluate(() => { const G = window.__game, N = G.state.npb; window.__bp2.setMode(N, 'physics-v1'); if (!window.__p7day) { window.__p7day = 1; if (N.mgr && N.mgr.hold) N.mgr.hold = 0; G.soloNextDay(); G.morningNotes = []; } }); await H.W(1500); await H.clear();
            await H.p.evaluate(() => { const sc = window.__game.stack.at(-1); window.__p7a = window.__bp7ui.analysis(sc, window.__game.state.npb); }); await H.W(1500);
            for (let k = 0; k < 4; k++) { await H.p.evaluate(k => { const m = window.__game.stack.at(-1).modal; if (m && m.kmp) m.kmp.st.tab = k; }, k); await H.W(700); await measure(H, vp, 'p7ana' + k, RES); }
          }
          await H.clear();
        } else if (name === 'livep7') await live(H, vp, RES, 'p7');
      } catch (e) { RES.push({ screen: name, viewport: `${vp.w}x${vp.h}`, error: String(e).slice(0, 300) }); }
    }
  } finally { RES.pageErrors = (RES.pageErrors || []).concat(H.errs.slice(0, 10).map(e => `${vp.w}x${vp.h}: ${e}`)); await H.ctx.close(); }
}

// 試合の生中継：cap_before2.js の live() と同じ（kmLiveRound → 作戦ボード → 開始 → lvStep(V,'inn') を2回）
async function live(H, vp, RES, sfx) {
  sfx = sfx ? '_' + sfx : '';
  const p = H.p;
  if (!(vp.h > vp.w * 1.05)) { RES.push({ screen: 'live', viewport: `${vp.w}x${vp.h}`, tag: `live_${vp.w}x${vp.h}`, issues: [], stats: {}, note: '横画面には試合采配（ライブ）の専用の描画がない（PT.live は縦のキャンバスだけ・screens_landscape.md）。始めてもホームが出たままなので測らない' }); return; }
  await H.clear(); await H.setTab('home');
  if (sfx) await p.evaluate(() => { const N = window.__game.state.npb; window.__bp2.setMode(N, 'physics-v1'); });
  await p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.stack.at(-1), N = G.state.npb; window.__lv = null; window.__lvP = ev('kmLiveRound')(sc, G, N); });
  await H.W(2500);
  for (let k = 0; k < 8; k++) {
    const lv = await p.evaluate(() => !!window.__lv); const m = await H.modalInfo();
    if (!m) { if (lv) break; await H.W(1500); continue; }
    if (m.title === '試合前の作戦ボード') { const idx = Math.max(0, m.items.findIndex(t => /試合開始/.test(String(t)))); await p.evaluate(i => window.__game.stack.at(-1).endModal(i), idx); }
    else await p.evaluate(() => window.__game.stack.at(-1).endModal(0));
    await H.W(1500);
  }
  if (!(await p.evaluate(() => !!window.__lv))) { RES.push({ screen: 'live', viewport: `${vp.w}x${vp.h}`, error: 'live did not start' }); return; }
  for (let k = 0; k < 2; k++) { await p.evaluate(() => { const V = window.__lv, sc = window.__game.stack.at(-1); if (sc.modal) { try { sc.endModal(-1); } catch (e) { } } if (V && !V.done) window.__tmEval('lvStep')(V, 'inn'); }); await H.W(2200); }
  await p.evaluate(() => { const sc = window.__game.stack.at(-1); if (sc.modal) { try { sc.endModal(-1); } catch (e) { } } const V = window.__lv; if (V) V.tab = 'vs'; });
  await measure(H, vp, 'live' + sfx, RES);
  await p.evaluate(() => { const V = window.__lv; if (V) V.tab = 'trk'; });
  await measure(H, vp, 'live_trk' + sfx, RES);
  // 球跡タブの下まで：外側（lv:main）と、球跡タブの中身の枠（lv4:trk）の両方を、それぞれの一番下（描いたときの max）にする。
  // 前の写しは lv:main だけを動かしていて、球跡タブの中身の枠の下（P7 の打球のパネル）が写っていなかった（測っていなかった）
  await p.evaluate(() => { const PT = window.__tmEval('PT'); PT.scroll['lv:main'] = 3000; PT.scroll['lv4:trk'] = 3000; }); await H.W(400);
  await p.evaluate(() => { const PT = window.__tmEval('PT'); for (const k of ['lv:main', 'lv4:trk']) { const r = (PT._regs || []).find(r => r.key === k); if (r) { PT.scroll[k] = r.max; PT.vel[k] = 0; } } }); await H.W(900);
  await measure(H, vp, 'live_trk' + sfx + '_end', RES);
  await p.evaluate(() => { const PT = window.__tmEval('PT'); PT.scroll['lv:main'] = 0; PT.scroll['lv4:trk'] = 0; });
}

// ---------------- 報告 ----------------
function writeReport(RES, meta) {
  const recs = RES.filter(r => r.tag || r.error);
  const checks = ['text_clip', 'text_overflow', 'text_overlap', 'overdraw', 'tap_size', 'tap_overlap', 'tap_offscreen', 'pixel', 'contrast', 'text_size', 'idle'];
  const tot = {}; for (const c of checks) tot[c] = { A: 0, B: 0, C: 0, D: 0 };
  for (const r of recs) for (const i of r.issues || []) { (tot[i.check] = tot[i.check] || { A: 0, B: 0, C: 0, D: 0 })[i.sev]++; }
  const json = { meta, thresholds: TH, totals: tot, results: recs, pageErrors: RES.pageErrors || [] };
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(json, null, 1));
  const L = [];
  L.push(`# canvas_qa の結果`, '', `- 対象：\`${meta.file}\``, `- セーブ：\`${meta.state}\``, `- 画面：${SCREENS.join(', ')}／表示：${VIEWPORTS.map(v => v.w + 'x' + v.h).join(', ')}／dpr ${DPR}`, `- 実行時間：${meta.elapsed}`, '');
  L.push('## 検査ごとの件数（A：操作を妨げる／B：視認性・理解を妨げる／C：品質を下げる／D：細部）', '', '| 検査 | A | B | C | D |', '|---|---|---|---|---|');
  for (const c of Object.keys(tot)) L.push(`| ${c} | ${tot[c].A} | ${tot[c].B} | ${tot[c].C} | ${tot[c].D} |`);
  L.push('', '## 画面ごと', '');
  for (const r of recs) {
    L.push(`### ${r.screen} ${r.viewport}${r.error ? '（失敗：' + r.error + '）' : ''}`);
    if (r.error) { L.push(''); continue; }
    if (r.note) { L.push('', '- ' + r.note, ''); continue; }
    const s = r.stats || {}; const c = {}; for (const i of r.issues || []) c[i.sev] = (c[i.sev] || 0) + 1;
    L.push('', `- 問題：A ${c.A || 0}・B ${c.B || 0}・C ${c.C || 0}・D ${c.D || 0}${r.annotated ? `（枠つきの写真：\`${r.annotated}\`）` : ''}`);
    if (s.mode) L.push(`- ${s.mode}：文字 ${s.texts}・押せる所 ${s.targets}・コントラスト未確認 ${s.contrastUnverified || 0}`);
    else if (s.canvas) L.push(`- キャンバス ${s.canvas.id}：画素 ${s.canvas.backing.join('×')}・CSS ${s.canvas.css.join('×')}・比 ${s.canvas.backingRatio}・命令 ${s.ops}・measureText ${s.measureText}・層 ${s.layers}`, `- 文字 ${s.texts}（検査 ${s.textsChecked}・切り取りの外 ${s.textsCulled}・下の層 ${s.textsUnderOverlay}・隠れた ${s.textsHidden}・コントラスト未確認 ${s.contrastUnverified}）`, `- 押せる所：${s.hitSource}・検査 ${s.hitsActive}・小さい ${s.hitsSmall}・重なり ${s.hitsOverlap}・入れ子 ${s.hitsNested}・画面外 ${s.hitsOffscreen}（基準 ${s.tapThreshold}px）`, `- 重ね塗り：最大 ${s.overdrawMax} 回・${TH.overdrawN} 回超 ${s.overdrawPct}%・隠れたパネル ${s.hiddenPanels}／fillRect ${s.fillRect}（整数でない ${s.fillRectFrac}）・drawImage ${s.drawImage}`);
    if (s.idle) L.push(`- 何もしないとき（#${s.idle.canvas}）：描きなおし ${s.idle.drawFps} 回／秒（rAF ${s.idle.rafFps} 回／秒）・${s.idle.opsPerSec} 命令／秒（全キャンバス ${s.idle.opsAllCanvasPerSec}）・Math.random ${s.idle.mathRandomPerSec} 回／秒`);
    const top = (r.issues || []).slice().sort((a, b) => a.sev.localeCompare(b.sev));
    if (top.length) { L.push('', '| # | 重 | 検査 | 内容 |', '|---|---|---|---|'); top.slice(0, 40).forEach(i => L.push(`| ${r.issues.indexOf(i) + 1} | ${i.sev} | ${i.check} | ${String(i.msg).replace(/\|/g, '｜').slice(0, 160)} |`)); if (top.length > 40) L.push(`| … | | | ほか ${top.length - 40} 件（report.json） |`); }
    L.push('');
  }
  if ((RES.pageErrors || []).length) { L.push('## ページのエラー', ''); for (const e of RES.pageErrors) L.push('- ' + e.replace(/\n/g, ' ').slice(0, 200)); }
  fs.writeFileSync(path.join(OUT, 'report.md'), L.join('\n') + '\n');
  return tot;
}

(async () => {
  const txt = fs.readFileSync(STATE, 'utf8'); const RES = [];
  console.log('canvas_qa', path.basename(FILE), 'viewports', VIEWPORTS.map(v => v.w + 'x' + v.h).join(','), 'screens', SCREENS.join(','));
  for (const vp of VIEWPORTS) { try { await runViewport(vp, RES, txt); } catch (e) { RES.push({ screen: '*', viewport: `${vp.w}x${vp.h}`, error: String(e).slice(0, 300) }); console.log('FAIL viewport', vp, e); } }
  if (browser) await browser.close();
  const tot = writeReport(RES, { file: FILE, state: STATE, elapsed: el(), date: new Date().toISOString() });
  console.log('done', el(), JSON.stringify(tot));
  process.exit(0);
})().catch(async e => { console.error('FATAL', e); try { if (browser) await browser.close(); } catch (e2) { } process.exit(1); });
