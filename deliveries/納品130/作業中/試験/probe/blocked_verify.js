// 0 試合で blocked になったときの確かめ（v6.1 の直しの確かめ）。D1k と同じ条件を予算 30 で
// 使い方: node blocked_verify.js <HD> <save> <spec.json> <dir> <out.json>
const path = require('path'), fs = require('fs'); const [HD, SAVE, SPEC, DIR, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); const spec = JSON.parse(fs.readFileSync(SPEC, 'utf8'));
  const r = await h.run({ command: 'campaignStart', args: { ...spec, dir: DIR, overwrite: true } }); const v = await h.run({ command: 'campaignVerify', args: {} });
  const o = { status: r.status, stop: r.stop, tries: r.tries, games: r.gamesCommitted, blocked: r.blocked || (h._camp && h._camp.blocked) || null, checks: v.checks ? v.checks.map(x => [x.name, x.ok, x.detail]) : v.error };
  fs.writeFileSync(OUT, JSON.stringify(o, null, 1)); process.stdout.write(JSON.stringify(o).slice(0, 1500) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
