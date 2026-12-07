// ---------------------------------------------------------------------------------------------
// 修正51：公式戦の全試合の一球ごとの記録（配球分析・捕手の配球イメージ・本塁打分析の絞り込みに使う）
//  ・これまで：AI戦略の「配球分析」は、捕手リードAI 1035 FINAL が画面のためにとっておく試合（保存中の試合：自分のチームの直近3試合・各600球まで）
//    だけから描いていた。ほかの試合・ほかの球団の試合は入らず、自動で進めた日のあとは「対象0球」「記録なし」になることがあった。
//  ・この版から：公式戦のすべての試合（自分の球団の試合も、他球団どうしの試合も）の、すべての投球を1球ずつ記録する（N.plog）。
//    1球の記録：球種・コース（13区画）・捕手の要求（球種・コース）・投球前のカウント・投球の結果（と打席の結果）・申告敬遠の印。
//    打席ごとの記録：投手・捕手・打者・試合の何打席目・回・表裏・アウト・走者・打席の左右・守備側の点差・投手のその試合の投球数。
//    試合ごとの記録：試合ID・日・ホーム・ビジター。
//    捕手の要求は、修正46 と同じ（1035 FINAL の一球の記録の req と同じ式。1035 FINAL のコードは変えない）。
//  ・記録するだけで、試合の進み方・乱数・成績・1035 FINAL の記録は変えない（乱数・時計を使わない）。
//  ・小さく保つために、1球を5文字・1打席を14文字の文字列にする（名前・球種・結果は年ごとの表の番号）。1シーズンでおよそ2MB。
//    今季と前の年だけ残す（被本塁打の記録と同じ）。それより前の年は、これまでどおりの集計（N.hrp.pc）だけが残る。
//  ・同じ試合をやり直したとき（イニングの頭からの復元・試合のやり直し）は、やり直した打席から先の記録を消してから記録しなおす（二重に数えない）。
// ---------------------------------------------------------------------------------------------
const PLOG_V = 1;
const PLOG_A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const PLOG_D = (() => { const m = new Int16Array(128).fill(-1); for (let i = 0; i < 64; i++) m[PLOG_A.charCodeAt(i)] = i; return m; })();
const PLOG_MAXID = 4095;
function plogStore(N) { N.plog = isObj(N.plog) ? N.plog : { v: PLOG_V, y: {} }; const L = N.plog; L.y = isObj(L.y) ? L.y : {}; return L; }
function plogYear(N, y) { const L = plogStore(N), k = String(y); let Y = L.y[k]; if (!isObj(Y)) Y = L.y[k] = { id: [], tp: [], rk: [], g: [], n: 0, on: null }; for (const f of ['id', 'tp', 'rk', 'g']) if (!Array.isArray(Y[f])) Y[f] = []; return Y; }
// 年ごとの表の番号（表は保存されるので、読みこんだあとは索引だけ作りなおす）
const PLOG_IX = new WeakMap();
function plogIx(Y, f) { let M = PLOG_IX.get(Y); if (!M) { M = {}; PLOG_IX.set(Y, M); } let m = M[f]; if (!m || m.size !== Y[f].length) { m = new Map(); Y[f].forEach((v, i) => m.set(v, i)); M[f] = m; } return m; }
function plogCode(Y, f, v, max) { const m = plogIx(Y, f); let i = m.get(v); if (i == null) { if (Y[f].length > max) return -1; i = Y[f].length; Y[f].push(v); m.set(v, i); } return i; }
const plogC = (v, n) => { let s = ''; for (let i = 0; i < n; i++) { s += PLOG_A[v & 63]; v = Math.floor(v / 64); } return s; };
const plogR = (s, i, n) => { let v = 0, m = 1; for (let k = 0; k < n; k++) { const c = PLOG_D[s.charCodeAt(i + k)]; v += (c < 0 ? 0 : c) * m; m *= 64; } return v; };
// 1打席の頭（'.' と13文字）
function plogPaHead(Y, x) {
  const ip = plogCode(Y, 'id', x.pid, PLOG_MAXID), ib = plogCode(Y, 'id', x.bid, PLOG_MAXID), ic = x.cid ? plogCode(Y, 'id', x.cid, PLOG_MAXID) : -1;
  if (ip < 0 || ib < 0 || (x.cid && ic < 0)) return null;
  const f9 = (x.bot ? 1 : 0) | ((x.outs & 3) << 1) | ((x.run & 7) << 3), f10 = (x.side === 'L' ? 1 : 0) | ((Math.max(-15, Math.min(15, x.diff)) + 16) << 1);
  return '.' + plogC(ip, 2) + plogC(ic + 1, 2) + plogC(ib, 2) + plogC(Math.min(4095, x.pa), 2) + plogC(Math.min(63, Math.max(0, x.inn)), 1) + plogC(f9, 1) + plogC(f10, 1) + plogC(Math.min(4095, Math.max(0, x.pc)), 2);
}
// 1球（5文字）
function plogPitchCode(Y, x) {
  const t = x.t ? plogCode(Y, 'tp', x.t, 30) : 31, rt = x.rt ? plogCode(Y, 'tp', x.rt, 30) : 31, rk = plogCode(Y, 'rk', x.rk, 62);
  const z = Number.isInteger(x.z) && x.z >= 0 && x.z < 13 ? x.z : 15, rz = Number.isInteger(x.rz) && x.rz >= 0 && x.rz < 13 ? x.rz : 15;
  const v = (t < 0 ? 30 : t) + 32 * (z + 16 * ((rt < 0 ? 30 : rt) + 32 * (rz + 16 * ((rk < 0 ? 63 : rk) + 64 * ((x.b & 3) + 4 * ((x.s & 3) + 4 * (x.ibb ? 1 : 0)))))));
  return plogC(v, 5);
}
// 試合の記録の打席の区切り（打席の番号）を読む
function plogSegs(s) { const out = []; let i = s.indexOf('.'); while (i >= 0) { const j = s.indexOf('.', i + 1); out.push([i, plogR(s, i + 7, 2)]); i = j; } return out; }
/* 1球ごと（公式戦だけ。hrpPitch のあと） */
{
  const _p = hrpPitch; hrpPitch = function (ctx, pid, cid, q, c0, bid, sit, r, d) {
    const ret = _p.apply(this, arguments);
    try {
      const N = ctx && ctx.N, S = ctx && ctx.S; if (!N || !S || !q || !pid || !bid || !sit || !hrpKindR()) return ret;
      const cur = typeof TM_CUR !== 'undefined' ? TM_CUR : null, y = num(S.y), Y = plogYear(N, y);
      if (Y.full) return ret;
      if (!Y.on) Y.on = { day: cur && cur.day != null ? cur.day : null, part: num(S.done) > 0 ? 1 : 0 };
      const gid = cur && cur.gid ? String(cur.gid) : `${y}-?-${num(S.done)}`;
      let G = Y.g.length ? Y.g[Y.g.length - 1] : null;
      if (!G || G.g !== gid) { G = null; for (let i = Y.g.length - 1; i >= Math.max(0, Y.g.length - 12); i--) if (Y.g[i] && Y.g[i].g === gid) { G = Y.g[i]; break; } }
      if (!G) { G = { g: gid, d: cur && cur.day != null ? cur.day : null, h: cur && cur.h || null, a: cur && cur.a || null, p: 0, n: 0, s: '' }; Y.g.push(G); if (!cur) Y.nocur = num(Y.nocur) + 1; }
      const pa = num(sit.pa), bot = !!sit.bottom, hs = num(sit.hs), as = num(sit.as);
      // やり直し（前の打席にもどった・同じ打席を0－0から投げなおした）：その打席から先の記録を消す
      const c00 = num(c0 && c0[0]) === 0 && num(c0 && c0[1]) === 0, lastLen = G.s ? G.s.length - G.s.lastIndexOf('.') : 0;
      if (G.s && (pa < G.p || (pa === G.p && c00 && lastLen > 14))) {
        const segs = plogSegs(G.s), k = segs.findIndex(v => v[1] >= pa);
        if (k >= 0) { const nSeg = segs.length - k, cutLen = G.s.length - segs[k][0], nP = Math.round((cutLen - nSeg * 14) / 5); G.n = Math.max(0, G.n - nP); Y.n = Math.max(0, Y.n - nP); G.s = G.s.slice(0, segs[k][0]); Y.redo = num(Y.redo) + 1; G.p = k > 0 ? segs[k - 1][1] : 0; }
      }
      { // 打席の頭（打席の途中で走者・アウト・点差・投手・捕手・打者が変わったときも、同じ打席の番号で場面を書きなおす）
        const b = Array.isArray(sit.b) ? sit.b : [], run = (b[0] ? 1 : 0) | (b[1] ? 2 : 0) | (b[2] ? 4 : 0);
        const head = plogPaHead(Y, { pid, cid: cid || null, bid, pa, inn: num(sit.inn), bot, outs: num(sit.outs), run, side: q.side || (typeof pdbSide === 'function' ? pdbSide(N, bid, pid) : 'R'), diff: bot ? as - hs : hs - as, pc: num(sit.pc) });
        if (!head) { Y.full = 1; return ret; }
        const li = G.s ? G.s.lastIndexOf('.') : -1;
        if (li < 0 || pa !== G.p || G.s.slice(li, li + 12) !== head.slice(0, 12)) { G.s += head; G.p = pa; }
      }
      let req = typeof PQC_REQ !== 'undefined' ? PQC_REQ.get(q) : null; if (!req && d && d.initial) req = [d.initial.t, d.initial.z];
      G.s += plogPitchCode(Y, { t: q.t || null, z: q.z, rt: req && req[0] ? String(req[0]) : null, rz: req ? req[1] : null, rk: `${q.k || ''}/${r && r.c ? r.c : ''}`, b: num(c0 && c0[0]), s: num(c0 && c0[1]), ibb: q.ibb ? 1 : 0 });
      G.n++; Y.n++;
    } catch (e) { }
    return ret;
  };
}
/* 前の年より古い年の一球の記録は消す（被本塁打の記録と同じ。集計 N.hrp.pc はこれまでどおり残る） */
{ const _kd = kmDaily; kmDaily = function (g) { const r = _kd.apply(this, arguments); try { const N = (g && g.state && g.state.npb) || CUR_N; if (N && N.L && N.S && isObj(N.plog)) { const y0 = num(N.S.y), L = plogStore(N); for (const k of Object.keys(L.y)) if (+k < y0 - 1) delete L.y[k]; } } catch (e) { console.error('[plog] daily', e); } return r; }; }
// ---- 読む：年ごとに列の形（型つき配列）にして持っておく ----
const PLOG_CACHE = new Map();
function plogCols(N, y) {
  const L = plogStore(N), Y = L.y[String(y)]; if (!isObj(Y) || !Array.isArray(Y.g)) return null;
  let len = 0; for (const G of Y.g) len += G.s ? G.s.length : 0;
  const key = String(y), c0 = PLOG_CACHE.get(key); if (c0 && c0.Y === Y && c0.len === len && c0.ng === Y.g.length) return c0;
  let np = 0, na = 0; for (const G of Y.g) { const s = G.s || ''; const nSeg = s.split('.').length - 1; na += nSeg; np += (s.length - nSeg * 14) / 5; }
  np = Math.max(0, Math.round(np));
  const P = { pa: new Int32Array(np), t: new Int8Array(np), z: new Int8Array(np), rt: new Int8Array(np), rz: new Int8Array(np), rk: new Int8Array(np), b: new Int8Array(np), s: new Int8Array(np), ibb: new Int8Array(np) };
  const A = { g: new Int32Array(na), p: new Int16Array(na), c: new Int16Array(na), bt: new Int16Array(na), no: new Int16Array(na), inn: new Int8Array(na), bot: new Int8Array(na), outs: new Int8Array(na), run: new Int8Array(na), side: new Int8Array(na), diff: new Int8Array(na), pc: new Int16Array(na), n: new Int16Array(na) };
  let pi = 0, ai = -1;
  Y.g.forEach((G, gi) => {
    const s = G.s || ''; let i = 0;
    while (i < s.length) {
      if (s[i] === '.') { ai++; A.g[ai] = gi; A.p[ai] = plogR(s, i + 1, 2); A.c[ai] = plogR(s, i + 3, 2) - 1; A.bt[ai] = plogR(s, i + 5, 2); A.no[ai] = plogR(s, i + 7, 2); A.inn[ai] = plogR(s, i + 9, 1);
        const f9 = plogR(s, i + 10, 1), f10 = plogR(s, i + 11, 1); A.bot[ai] = f9 & 1; A.outs[ai] = (f9 >> 1) & 3; A.run[ai] = (f9 >> 3) & 7; A.side[ai] = f10 & 1; A.diff[ai] = (f10 >> 1) - 16; A.pc[ai] = plogR(s, i + 12, 2); i += 14; continue; }
      if (ai < 0 || pi >= np) { i += 5; continue; }
      let v = plogR(s, i, 5); i += 5;
      P.pa[pi] = ai; P.t[pi] = v % 32; v = Math.floor(v / 32); P.z[pi] = v % 16; v = Math.floor(v / 16); P.rt[pi] = v % 32; v = Math.floor(v / 32); P.rz[pi] = v % 16; v = Math.floor(v / 16);
      P.rk[pi] = v % 64; v = Math.floor(v / 64); P.b[pi] = v % 4; v = Math.floor(v / 4); P.s[pi] = v % 4; v = Math.floor(v / 4); P.ibb[pi] = v % 2; A.n[ai]++; pi++;
    }
  });
  const C = { Y, len, ng: Y.g.length, y: +y, np: pi, na: ai + 1, P, A, id: Y.id.slice(), tp: Y.tp.slice(), rk: Y.rk.slice(), g: Y.g.map(G => ({ g: G.g, d: G.d, h: G.h, a: G.a })) };
  PLOG_CACHE.set(key, C); return C;
}
function plogYears(N) { const L = isObj(N && N.plog) ? N.plog : null; if (!L || !isObj(L.y)) return []; return Object.keys(L.y).filter(k => isObj(L.y[k]) && num(L.y[k].n) > 0).map(Number).sort((a, b) => b - a); }
// 1球を物にする（試験・ヘッドレス用。画面は列のまま数える）
function plogRow(C, i) {
  const P = C.P, A = C.A, a = P.pa[i], G = C.g[A.g[a]], bot = A.bot[a], [k, c] = String(C.rk[P.rk[i]] || '/').split('/');
  return { g: G.g, d: G.d, h: G.h, a: G.a, bat: bot ? G.h : G.a, fld: bot ? G.a : G.h, pid: C.id[A.p[a]], cid: A.c[a] >= 0 ? C.id[A.c[a]] : null, bid: C.id[A.bt[a]], pa: A.no[a], inn: A.inn[a], bottom: bot, outs: A.outs[a], run: A.run[a], side: A.side[a] ? 'L' : 'R', diff: A.diff[a], pc: A.pc[a],
    t: P.t[i] < 30 ? C.tp[P.t[i]] : null, z: P.z[i] < 13 ? P.z[i] : null, rt: P.rt[i] < 30 ? C.tp[P.rt[i]] : null, rz: P.rz[i] < 13 ? P.rz[i] : null, k, c: c || '', b: P.b[i], s: P.s[i], ibb: P.ibb[i] };
}
if (typeof window !== 'undefined') window.__plog = { cols: y => { try { return plogCols(CUR_N, y); } catch (e) { return null; } }, years: () => { try { return plogYears(CUR_N); } catch (e) { return []; } } };
