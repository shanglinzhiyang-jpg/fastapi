// CI4 本体A-2 の A2-T12 の診断用の写し（判定には使わない）：dot-npb-design の browser_perf.js に、5日後に GC をさせてから測るヒープ（heapAfterGC）を足しただけ。ほかは元と同じ。
// デザイン刷新の前後の性能（ブラウザ版）：起動・セーブの読みこみ・セーブ・1日（試合）・画面の切りかえ・メモリ・ファイルの大きさ
// node browser_perf.js <html> <state.json> <out.json> [回数=3]
// 同じ機械・同じセーブ・同じ乱数の種で、前と後を同じ回数はかる。ほかの重い処理が動いていないときにはかること。
const fs = require('fs'), path = require('path');
// dot-npb-design 版：playwright を ① require('playwright')（NODE_PATH を含む）② 環境変数 DOTNPB_PLAYWRIGHT ③ /opt/node-tools/node_modules/playwright の順にさがす
const { chromium } = (() => { for (const t of ['playwright', process.env.DOTNPB_PLAYWRIGHT, '/opt/node-tools/node_modules/playwright'].filter(Boolean)) { try { return require(t); } catch (e) { } } console.error('playwright が見つからない（NODE_PATH か DOTNPB_PLAYWRIGHT を設定）'); process.exit(2); })();
const [file, stateF, outF, repS] = process.argv.slice(2); const REP = +(repS || 3);
const ms0 = () => Number(process.hrtime.bigint() / 1000000n);
async function one(i) {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(String(e.message).slice(0, 200)));
  await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; let x = 12345; Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; });
  const R = { run: i };
  let t = ms0(); await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 300000 }); R.loadEventMs = ms0() - t;
  await p.waitForFunction(() => !!(window.__game && window.__tmEval), null, { timeout: 120000 }); R.bootReadyMs = ms0() - t;
  const cdp = await ctx.newCDPSession(p); await cdp.send('Performance.enable');
  const heap = async () => { const m = (await cdp.send('Performance.getMetrics')).metrics; const g = k => (m.find(x => x.name === k) || {}).value; return { usedMB: +(g('JSHeapUsedSize') / 1048576).toFixed(1), totalMB: +(g('JSHeapTotalSize') / 1048576).toFixed(1), nodes: g('Nodes'), listeners: g('JSEventListeners') }; };
  R.heapTitle = await heap();
  const j = fs.readFileSync(stateF, 'utf8');
  R.loadStateMs = await p.evaluate(j => { const t0 = performance.now(); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); return Math.round(performance.now() - t0); }, j);
  await p.waitForTimeout(1500); R.heapLoaded = await heap();
  R.saveMs = []; for (let k = 0; k < 3; k++) R.saveMs.push(await p.evaluate(async () => { const t0 = performance.now(); await window.__game.save(); return Math.round(performance.now() - t0); }));
  // 1日ずつ5日（公式戦の日は全試合を早送りで行う）
  R.dayMs = await p.evaluate(() => { const G = window.__game, out = []; for (let k = 0; k < 5; k++) { const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; const t0 = performance.now(); G.soloNextDay(); G.morningNotes = []; out.push(Math.round(performance.now() - t0)); } return out; });
  // 1フレームの描画（いまの画面）：requestAnimationFrame を20回まわして、1回の間隔をはかる
  R.frameMs = await p.evaluate(() => new Promise(res => { const ts = []; const f = t => { ts.push(t); if (ts.length < 21) requestAnimationFrame(f); else { const d = ts.slice(1).map((v, i) => v - ts[i]); d.sort((a, b) => a - b); res({ median: +d[10].toFixed(1), max: +d[19].toFixed(1) }); } }; requestAnimationFrame(f); }));
  R.heapAfterDays = await heap();
  await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.collectGarbage'); await p.waitForTimeout(300); R.heapAfterGC = await heap(); /* A2-T12 の診断：GC のあとのヒープ */
  R.errors = errs.slice(0, 5); await b.close(); return R;
}
(async () => {
  const runs = []; for (let i = 0; i < REP; i++) { const r = await one(i); runs.push(r); console.log(JSON.stringify(r)); }
  const med = a => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const sum = { file: path.basename(file), bytes: fs.statSync(file).size, runs: REP, bootReadyMs: med(runs.map(r => r.bootReadyMs)), loadEventMs: med(runs.map(r => r.loadEventMs)), loadStateMs: med(runs.map(r => r.loadStateMs)), saveMs: med(runs.flatMap(r => r.saveMs)), dayMs: med(runs.flatMap(r => r.dayMs)), frameMedianMs: med(runs.map(r => r.frameMs.median)), heapLoadedMB: med(runs.map(r => r.heapLoaded.usedMB)), heapAfterDaysMB: med(runs.map(r => r.heapAfterDays.usedMB)), listenersAfterDays: med(runs.map(r => r.heapAfterDays.listeners)), heapAfterGCMB: med(runs.map(r => r.heapAfterGC.usedMB)), errors: runs.flatMap(r => r.errors).slice(0, 5) };
  fs.writeFileSync(outF, JSON.stringify({ summary: sum, runs }, null, 1)); console.log('SUMMARY ' + JSON.stringify(sum)); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
