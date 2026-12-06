// 診断（E-2 の不合格の原因）：同じページで、S3 の包みなし→あり→あり→なしを 20 日ずつ。区切りごとに CDP で gc してヒープを測る
// 包みが一定の量を持ちつづける（あり→なしで減る）のか、日ごとに増える（もれ）のかを分ける
// node heap_diag.js <html> <physics-v1 の状態.json> <mode> <out.json> [days=20]
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const [html, physF, MODE, outF, dA] = process.argv.slice(2); const D = +(dA || 20);
(async () => {
  const o = JSON.parse(fs.readFileSync(physF, 'utf8')), st = o.state || o, N0 = st.npb; delete N0.bpExtras;
  if (MODE === 'shadow') { N0.bpMode = 'shadow'; N0.bpModeVer = 'bp-1.0-p2'; } else if (MODE === 'legacy') { delete N0.bpMode; delete N0.bpModeVer; }
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144 --expose-gc', '--enable-precise-memory-info'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await p.addInitScript(() => { let x = 1; Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
  const cdp = await p.context().newCDPSession(p);
  const heap = async () => { for (let i = 0; i < 3; i++) await cdp.send('HeapProfiler.collectGarbage'); const u = await cdp.send('Runtime.getHeapUsage'); return Math.round(u.usedSize / 1048576 * 10) / 10; };
  await p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); const N = G.state.npb; if (N.mgr && N.mgr.hold) N.mgr.hold = 0; window.__ce0 = console.error; }, JSON.stringify(st));
  const R = { mode: MODE, days: D, steps: [] }; R.steps.push({ step: 'start', heap: await heap() });
  for (const [nm, off] of [['なし1', 1], ['あり1', 0], ['あり2', 0], ['なし2', 1]]) {
    const v = await p.evaluate(({ off, D }) => { window.__DAYTX_OFF = off; const G = window.__game; const t = performance.now(); for (let d = 0; d < D; d++) { G.soloNextDay(); G.morningNotes = []; }
      const ev = window.__tmEval; let pre = null, sv = null, cur = null; try { pre = !!ev('DAYTX').pre; } catch (e) { pre = 'ERR'; } try { sv = !!ev('SV_UNDO'); } catch (e) { sv = 'ERR'; } try { cur = !!ev('BP4TXF').cur; } catch (e) { cur = 'ERR'; }
      return { ms: Math.round(performance.now() - t), day: G.state.day, stLen: JSON.stringify(G.state).length, ceSame: console.error === window.__ce0, pre, sv, cur }; }, { off, D });
    await p.waitForTimeout(300); v.heap = await heap(); v.step = nm; R.steps.push(v); console.log(JSON.stringify(v)); fs.writeFileSync(outF, JSON.stringify(R, null, 1));
  }
  const s = R.steps; R.delta = s.slice(1).map((x, i) => ({ step: x.step, dHeap: Math.round((x.heap - s[i].heap) * 10) / 10, dSt: x.stLen - (s[i].stLen || s[0].stLen || 0) }));
  console.log(JSON.stringify(R.delta)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
