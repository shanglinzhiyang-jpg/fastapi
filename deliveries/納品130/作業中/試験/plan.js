const path = require('path'), fs = require('fs'); const HD = process.argv[2]; const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(process.argv[3]);
  for (const f of process.argv.slice(4)) { const spec = JSON.parse(fs.readFileSync(f, 'utf8')); const t0 = process.hrtime.bigint(); const p = await h.run({ command: 'campaignPlan', args: spec }); const s = await h.run({ command: 'campaignStart', args: { ...spec, run: false } });
    process.stdout.write(JSON.stringify({ file: path.basename(f), planStatus: p.ok ? p.feasibility.status : p.error, issues: p.ok ? p.feasibility.issues : null, start: s.ok ? 'started' : s.error.code, startIssues: s.ok ? null : (s.error.detail && s.error.detail.issues || []).map(x => x.class + ':' + x.cond), ms: Number(process.hrtime.bigint() - t0) / 1e6 }) + '\n');
    if (s.ok) await h.run({ command: 'campaignCancel', args: {} }); }
  process.exit(0); })().catch(e => { process.stdout.write('ERR ' + e.stack + '\n'); process.exit(1); });
