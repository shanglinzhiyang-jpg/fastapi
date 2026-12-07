// X-1・A-1x の診断（合否なし。2026-12-07）：残りの日があり物理のモードが使えないセーブを開いたあと、
// 止めた窓がどこから出て、閉じるとまた出るのか、シナリオの窓・メニューに行けるのかを調べる。
// node s3_x1diag.js <html> <physics-v1 の状態.json> <out.json> [vk=physics-v9]
// ゲームの中身は変えない（関数を包んで数えるだけ。試験用のページの中だけ）。
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const [html, physF, outF, vkA] = process.argv.slice(2);
const R = { html: path.basename(html), steps: [] };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
(async () => {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 300)));
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text().slice(0, 300)); });
  await p.addInitScript(() => {
    let x = 1; window.__rcnt = 0;
    window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; };
    window.__reseed('boot61');
    Math.random = () => { window.__rcnt++; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
    window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { };
  });
  await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
  const physJ = fs.readFileSync(physF, 'utf8');
  const o = JSON.parse(physJ), st = o.state || o, N = st.npb; delete N.bpExtras; const vk = vkA || 'physics-v9';
  if (vk === 'physics-v9') N.bpMode = 'physics-v9'; else { N.bpMode = 'physics-v1'; N.bpModeVer = 'bp-9.9'; }
  N.lastDay = Number(N.lastDay) - 1; const J = JSON.stringify(st);
  R.vk = vk; R.lastDayInSave = N.lastDay; R.day = st.day;
  // 数えるだけの包み（試験のページの中だけ）
  await p.evaluate(() => {
    window.__x1 = { adv: [], stop: [], info: [], pick: [], qpush: [] };
    const stk = () => String(new Error().stack).split('\n').slice(2, 9).map(s => s.trim().replace(/\(file:.*?:(\d+):(\d+)\)/, '(L$1)').replace(/file:\/\/\S+?:(\d+):(\d+)/, 'L$1')).join(' <- ');
    window.__x1.stk = stk;
    window.__tmEval('(() => { const _a = advance; advance = function (g) { window.__x1.adv.push({ t: Date.now(), day: g && g.state ? g.state.day : null, lastDay: g && g.state && g.state.npb ? g.state.npb.lastDay : null, stk: window.__x1.stk() }); return _a.apply(this, arguments); }; })()');
    window.__tmEval('(() => { const _s = daytxStop; daytxStop = function (g, where, chk, sc) { window.__x1.stop.push({ t: Date.now(), where, hasSc: !!sc, stk: window.__x1.stk() }); return _s.apply(this, arguments); }; })()');
    window.__tmEval('(() => { const P = NpbScene.prototype; const _i = P.info, _p = P.pick; P.info = function (title, lines) { window.__x1.info.push({ t: Date.now(), title: String(title).slice(0, 60), replaced: this.modal ? String(this.modal.title || "").slice(0, 60) : null, stk: window.__x1.stk() }); return _i.apply(this, arguments); }; if (_p) P.pick = function (title) { window.__x1.pick.push({ t: Date.now(), title: String(title).slice(0, 60), replaced: this.modal ? String(this.modal.title || "").slice(0, 60) : null, stk: window.__x1.stk() }); return _p.apply(this, arguments); }; })()');
  });
  const look = tag => p.evaluate(tag => { const G = window.__game, sc = G.ui && G.ui(), N = G.state && G.state.npb, Z = N && N.mgr && N.mgr.scen; let di = null; try { const i = window.__daytx.info(); di = { n: i.n, stop: i.stop }; } catch (e) { }
    const m = sc && sc.modal; if (m && !m.__x1id) m.__x1id = (window.__x1.mid = (window.__x1.mid || 0) + 1);
    return { tag, t: Date.now(), scene: sc ? (sc.constructor && sc.constructor.name) : null, stack: (G.stack || []).map(s => s && s.constructor && s.constructor.name), modal: m ? { id: m.__x1id, kind: m.kind, title: String(m.title || '').slice(0, 60) } : null, busy: sc ? sc.busy : null, queue: sc && sc.queue ? sc.queue.map(q => String(q.title || '').slice(0, 40)) : null,
      zBusy: Z ? Z.busy : 'noZ', zSetup: Z ? !!Z.setup : null, mNotes: (G.morningNotes || []).length, daytx: di, lastDay: N ? N.lastDay : null, day: G.state.day, draws: window.__rcnt,
      cnt: { adv: window.__x1.adv.length, stop: window.__x1.stop.length, info: window.__x1.info.length, pick: window.__x1.pick.length } }; }, tag);
  const t0 = await p.evaluate(j => { try { if (window.__TitleFX) window.__TitleFX.stop(); } catch (e) { } window.__reseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__x1.c0 = window.__rcnt; window.__tmEval('openNPB')(G); const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; return Date.now(); }, J);
  R.t0 = t0; R.steps.push(await look('open直後'));
  for (let i = 0; i < 20; i++) { await p.waitForTimeout(150); R.steps.push(await look('待ち' + (i + 1))); } put();
  // 窓を閉じる（endModal(0)）を8回。毎回 800ms 待つ
  for (let k = 0; k < 8; k++) {
    const pre = await look('閉じる前' + (k + 1));
    const did = await p.evaluate(() => { const sc = window.__game.ui(); if (sc && sc.modal) { sc.endModal(0); return true; } return false; });
    await p.waitForTimeout(800); const post = await look('閉じた後' + (k + 1)); R.steps.push({ ...pre, did }, post); put();
  }
  // 画面を実際にタップして閉じる（6回、窓の下のほう）
  for (let k = 0; k < 4; k++) { await p.mouse.click(195, 700); await p.waitForTimeout(700); R.steps.push(await look('タップ後' + (k + 1))); }
  // メニューの「物理エンジン」：ホームの項目にあるか、その項目を開けるか（行の id 'bp7'）
  R.menu = await p.evaluate(() => { const sc = window.__game.ui(); const out = { hasRows: false };
    try { const src = window.__tmEval('typeof npbMenuRows === "function" ? "fn" : "none"'); out.src = src; } catch (e) { out.src = 'err'; }
    out.hits = sc && Array.isArray(sc.hits) ? sc.hits.length : null; return out; });
  R.calls = await p.evaluate(() => ({ adv: window.__x1.adv.slice(0, 12), stop: window.__x1.stop.slice(0, 12), info: window.__x1.info.slice(0, 16), pick: window.__x1.pick.slice(0, 8), nAdv: window.__x1.adv.length, nStop: window.__x1.stop.length, nInfo: window.__x1.info.length, nPick: window.__x1.pick.length, draws: window.__rcnt - window.__x1.c0 }));
  R.errs = errs.slice(0, 40); put(); await b.close(); console.log('DONE', JSON.stringify(R.calls).slice(0, 600)); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); R.err = String(e.stack); put(); process.exit(1); });
