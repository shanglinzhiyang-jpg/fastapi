const path = require('path'); const HD = process.argv[2]; const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const out = s => process.stdout.write(s + '\n');
(async () => {
  const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(process.argv[3]);
  const spec = JSON.parse(process.argv[4]);
  const t0 = Date.now(); const p = await h.run({ command: 'campaignPlan', args: { ...spec, probe: +(process.argv[6] || 0) } });
  out('PLAN ' + JSON.stringify(p).slice(0, 3000));
  if (!p.ok || p.feasibility.status !== 'ok') { process.exit(0); }
  const r = await h.run({ command: 'campaignStart', args: { ...spec, dir: process.argv[5] || null, overwrite: true } });
  out('START ' + JSON.stringify(r).slice(0, 4000));
  const v = await h.run({ command: 'campaignVerify', args: {} }); out('VERIFY ' + JSON.stringify(v).slice(0, 3000));
  const rp = await h.run({ command: 'campaignReport', args: {} }); out('REPORT ' + JSON.stringify(rp.report && rp.report.games).slice(0, 1500));
  out('ms ' + (Date.now() - t0) + ' errors ' + JSON.stringify(h.errors.slice(-5)));
  process.exit(0);
})().catch(e => { out('ERR ' + (e && e.stack || e)); process.exit(1); });
