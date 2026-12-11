// 診断（納品129 M10）：別々のプロセスで、再試行（1試合→復元、毎回イベントループへもどす）の時間のうち GC にかかった時間を数える。
// node --expose-gc --max-old-space-size=2096 gcdiag.js <HD> <save> <回数> <out.json>
const path = require('path'), fs = require('fs'); const { PerformanceObserver, performance } = require('perf_hooks');
const [HD, SAVE, NSTR, OUT] = process.argv.slice(2); const NREP = Number(NSTR || 30);
const { DotHeadless } = require(path.join(path.resolve(HD), 'headless-api.js'));
const now = () => Number(process.hrtime.bigint()) / 1e6; // v2：ヘッドレスはゲームのために performance.now を止めるので、壁時計は hrtime
(async () => { const o = { HD: path.basename(HD), n: NREP }; const H = new DotHeadless({ seed: 501, logs: false, quiet: true }); H.loadSave(SAVE); global.gc();
  const snap = H._snapAll(); let gcMs = 0, gcN = 0, gcMajor = 0; const kinds = {};
  const obs = new PerformanceObserver(list => { for (const e of list.getEntries()) { gcMs += e.duration; gcN++; const k = (e.detail && e.detail.kind) || e.kind; kinds[k] = (kinds[k] || 0) + e.duration; } }); obs.observe({ entryTypes: ['gc'] });
  // 1回目は温めとして数えない
  H.advanceExactGames(1); H._restoreAll(snap); await new Promise(r => setImmediate(r)); await new Promise(r => setTimeout(r, 50)); gcMs = 0; gcN = 0; for (const k in kinds) delete kinds[k];
  const t0 = now(); const cpu0 = process.cpuUsage(); const ts = [];
  for (let i = 0; i < NREP; i++) { const a = now(); H.advanceExactGames(1); H._restoreAll(snap); ts.push(now() - a); await new Promise(r => setImmediate(r)); }
  await new Promise(r => setTimeout(r, 100)); const cpu = process.cpuUsage(cpu0);
  o.wallMs = Math.round(now() - t0); o.meanMs = +(ts.reduce((x, y) => x + y, 0) / ts.length).toFixed(1); o.gcMs = Math.round(gcMs); o.gcPerRetry = +(gcMs / NREP).toFixed(1); o.gcN = gcN; o.kinds = Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, Math.round(v)]));
  o.cpuUserMs = Math.round(cpu.user / 1000); o.cpuSysMs = Math.round(cpu.system / 1000); o.noGcPerRetry = +((o.wallMs - gcMs) / NREP).toFixed(1);
  obs.disconnect(); fs.writeFileSync(OUT, JSON.stringify(o, null, 1)); console.log(JSON.stringify(o)); process.exit(0); })().catch(e => { console.error(e); process.exit(1); });
