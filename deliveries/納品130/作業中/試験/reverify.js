// v6.1（campaignVerify の直し）で、v6 で終わったキャンペーンの区切りを読みなおして、確かめ（作りなおしつき）を流しなおす
// 使い方: node reverify.js <HD> <save> <out.json> <dir>...
const path = require('path'), fs = require('fs'); const [HD, SAVE, OUT, ...DIRS] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const res = [];
  for (const d of DIRS) { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE);
    const r = await h.run({ command: 'campaignResume', args: { dir: d } }); let v = null;
    if (r.ok && r.alreadyFinished) v = await h.run({ command: 'campaignVerify', args: { replay: true } });
    const row = { dir: d, resumed: r.ok, alreadyFinished: !!r.alreadyFinished, err: r.error || null, status: r.status, games: r.gamesCommitted, checks: v && v.checks ? v.checks.map(x => [x.name, x.ok]) : (v && v.error) || null };
    row.allOk = Array.isArray(row.checks) && row.checks.every(x => x[1]); res.push(row); process.stdout.write(JSON.stringify(row) + '\n'); }
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.stdout.write('REVERIFY_DONE ' + res.filter(x => x.allOk).length + '/' + res.length + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
