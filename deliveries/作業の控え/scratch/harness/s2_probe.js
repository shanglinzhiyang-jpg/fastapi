// 調べ：ブラウザでセーブ（G.state）を開いたとき、物理の包みが入るか（読むだけ）
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const [file, stateF] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
  const before = await p.evaluate(() => ({ inst: window.__bp2.installed() }));
  await p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(stateF, 'utf8'));
  await p.waitForTimeout(800);
  const after = await p.evaluate(() => { const N = window.__game.state.npb; return { mode: N.bpMode, ver: N.bpModeVer, inst: window.__bp2.installed(), modeOf: window.__bp2.modeOf(N), txOn: window.__bp4tx.info().on }; });
  const d1 = await p.evaluate(() => { const G = window.__game, N = G.state.npb; const s0 = (() => { try { return window.__tmEval('BP4').summary(); } catch (e) { return { err: String(e) }; } })(); if (N.mgr && N.mgr.hold) N.mgr.hold = 0; const done0 = N.S.done; G.soloNextDay(); G.morningNotes = []; const s1 = (() => { try { return window.__tmEval('BP4').summary(); } catch (e) { return { err: String(e) }; } })(); return { done0, done1: N.S.done, inst: window.__bp2.installed(), dec0: s0.decided, dec1: s1.decided, bp2n: window.__tmEval('BP2_S').n }; });
  console.log(JSON.stringify({ before, after, d1 })); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
