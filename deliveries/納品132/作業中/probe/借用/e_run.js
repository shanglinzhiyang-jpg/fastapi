// 使い方: node e_run.js <HD> <save> <spec.json> <dir> <mode: full|part|resume> <out.json> [tries]
const path = require('path'), fs = require('fs'), crypto = require('crypto'); const [HD, SAVE, SPEC, DIR, MODE, OUT, TRIES] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js')); const sha = t => crypto.createHash('sha256').update(t).digest('hex');
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); const spec = JSON.parse(fs.readFileSync(SPEC, 'utf8')); let r;
  if (MODE === 'full') r = await h.run({ command: 'campaignStart', args: { ...spec, dir: DIR, overwrite: true } });
  else if (MODE === 'part') r = await h.run({ command: 'campaignStart', args: { ...spec, dir: DIR, overwrite: true, tries: +TRIES } });
  else r = await h.run({ command: 'campaignResume', args: { dir: DIR } });
  const C = h._camp; const o = { mode: MODE, ok: r.ok, err: r.error || null, status: r.status, stop: r.stop, tries: r.tries, games: r.gamesCommitted, warnings: r.warnings, final: r.final ? { result: r.final.result, conds: r.final.conditions.map(c => [c.id, c.status, c.value]) } : null,
    seeds: C ? C.ledger.map(g => [g.g, g.seed, g.try, g.tried, g.how, g.rebuilt ? 1 : 0, g.sig]) : null, stateSha: C ? sha(h._cmpStateText()) : null };
  if (r.ok && C && ['achieved', 'partial', 'unmet'].includes(C.status)) { const v = await h.run({ command: 'campaignVerify', args: { replay: true } }); o.verify = v.checks ? v.checks.map(x => [x.name, x.ok]) : v.error; }
  fs.writeFileSync(OUT, JSON.stringify(o, null, 1)); process.stdout.write(JSON.stringify({ mode: o.mode, status: o.status, stop: o.stop && o.stop.reason, tries: o.tries, games: o.games, result: o.final && o.final.result, sha: o.stateSha && o.stateSha.slice(0, 12), verify: o.verify }) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
