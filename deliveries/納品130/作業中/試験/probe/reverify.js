// v6.1（campaignVerify の直し）で、v6 で終わったキャンペーンの区切りを読みなおして、確かめ（作りなおしつき）を流しなおす
// 使い方: node reverify.js <HD> <save> <out.json> <dir>...（環境変数 REPLAY=exact で、捨てた試行もふくめて探索と同じ順に作りなおす）
const path = require('path'), fs = require('fs'); const [HD, SAVE, OUT, ...DIRS] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const res = [];
  for (const d of DIRS) { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE);
    const r = await h.run({ command: 'campaignResume', args: { dir: d } }); let v = null;
    if (r.ok && r.alreadyFinished) v = await h.run({ command: 'campaignVerify', args: { replay: process.env.REPLAY === 'exact' ? 'exact' : true } });
    const row = { dir: d, resumed: r.ok, alreadyFinished: !!r.alreadyFinished, err: r.error || null, status: r.status, games: r.gamesCommitted, checks: v && v.checks ? v.checks.map(x => [x.name, x.ok]) : (v && v.error) || null };
    row.allOk = Array.isArray(row.checks) && row.checks.every(x => x[1]); if (v && v.checks) { const rp = v.checks.find(x => x.name === 'replay'); if (rp && rp.detail) { const d = rp.detail; row.replay = { mode: d.mode, games: d.games, tries: d.tries, mismatch: d.mismatch, finalState: d.finalState, liveState: d.liveState, liveRestored: d.liveRestored, error: d.error, diffPaths: d.diffPaths }; } } res.push(row); process.stdout.write(JSON.stringify(row) + '\n'); }
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.stdout.write('REVERIFY_DONE ' + res.filter(x => x.allOk).length + '/' + res.length + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
