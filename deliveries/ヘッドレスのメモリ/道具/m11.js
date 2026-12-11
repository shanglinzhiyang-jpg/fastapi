// M11：直した版で1シーズンを最後まで（自分の全試合）。エラーの数・試合数・メモリ
// node --expose-gc m11.js <HD> <team> <seed> <out.json>
const path = require('path'), fs = require('fs'); const [HD, TEAM, SEED, OUT] = process.argv.slice(2); const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const MB = b => +(b / 1048576).toFixed(1); const now = () => Number(process.hrtime.bigint()) / 1e6;
(async () => { const o = { HD: path.basename(HD), team: TEAM, seed: +SEED }; const t0 = now();
  try { const H = new DotHeadless({ seed: +SEED, quiet: true }); const a = await H.run({ command: 'newSeason', args: { team: TEAM } }); o.newSeason = a.ok;
    const r = await H.run({ command: 'finishSeason' }); o.finish = r.ok; o.finishErr = r.error || null; const N = H._N(); o.myGames = H._myGames(N); o.done = N.S.done; o.N = N.S.N; o.errors = H.errors.length; o.errorsSample = H.errors.slice(0, 5);
    o.record = H._record ? H._record(N) : null; global.gc(); const m = process.memoryUsage(); o.heap = MB(m.heapUsed); o.maxRss = MB(process.resourceUsage().maxRSS * 1024);
  } catch (e) { o.err = String(e && e.stack || e).slice(0, 1200); }
  o.ms = Math.round(now() - t0); fs.writeFileSync(OUT, JSON.stringify(o, null, 1)); console.log(JSON.stringify(o)); process.exit(0); })();
