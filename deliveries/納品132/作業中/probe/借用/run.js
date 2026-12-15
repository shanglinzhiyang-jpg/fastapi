// 使い方: node run.js <HD> <save> <spec.json> <dir> <out.json> [上書きJSON]
const path = require('path'), fs = require('fs'); const HD = process.argv[2]; const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const out = s => process.stdout.write(s + '\n'); const hr = () => Number(process.hrtime.bigint()) / 1e6;
(async () => {
  const t0 = hr(); let pkHeap = 0, pkRss = 0; const smp = () => { const m = process.memoryUsage(); pkHeap = Math.max(pkHeap, m.heapUsed); pkRss = Math.max(pkRss, m.rss); }; const iv = setInterval(smp, 500);
  const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(process.argv[3]);
  const spec = Object.assign(JSON.parse(fs.readFileSync(process.argv[4], 'utf8')), process.argv[7] ? JSON.parse(process.argv[7]) : {});
  const p = await h.run({ command: 'campaignPlan', args: spec });
  const R = { spec, plan: p, t0: new Date().toISOString() };
  if (p.ok && p.feasibility.status === 'ok') {
    const r = await h.run({ command: 'campaignStart', args: { ...spec, dir: process.argv[5], overwrite: true } }); R.start = r;
    const v = await h.run({ command: 'campaignVerify', args: { replay: !!spec.verifyReplay } }); R.verify = v;
    const rp = await h.run({ command: 'campaignReport', args: {} }); R.report = rp;
  }
  smp(); clearInterval(iv); R.ms = hr() - t0; R.peakHeapMB = +(pkHeap / 1048576).toFixed(1); R.peakRssMB = +(pkRss / 1048576).toFixed(1); R.maxRssMB = +(process.resourceUsage().maxRSS / 1024).toFixed(1); R.errors = h.errors.slice(-10);
  fs.writeFileSync(process.argv[6], JSON.stringify(R, null, 1));
  const st = R.start || {}; const fin = st.final || null; const vc = (R.verify && R.verify.checks) || [];
  out(JSON.stringify({ ok: st.ok, err: st.error && st.error.code, status: st.status, result: fin && fin.result, byTier: fin && fin.byTier.map(x => x.tier + ' ' + x.met + '/' + x.total).join(' '), tries: st.tries, games: st.gamesCommitted, rebuilds: st.rebuilds, avgTryMs: st.avgTryMs, elapsedSec: st.elapsedSec, stop: st.stop && st.stop.reason, verifyN: vc.length, verifyFails: vc.filter(x => !x.ok).map(x => x.name), sec: +(R.ms / 1000).toFixed(1), maxRssMB: R.maxRssMB, peakHeapMB: R.peakHeapMB, errors: R.errors.length }));
  process.exit(0);
})().catch(e => { out('ERR ' + (e && e.stack || e)); process.exit(1); });
