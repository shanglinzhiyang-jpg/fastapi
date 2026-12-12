// F の行き詰まった回（blocked）を、同じ条件・同じ種・同じ予算で流しなおし、取り消しの前に確かめる（dur2 の不備の埋めあわせ）。
// dur2 は blocked／budget のとき campaignCancel のあとに campaignVerify を呼んでいたため、確かめが NO_CAMPAIGN になっていた。
// 使い方: node --expose-gc --max-old-space-size=M fblk.js <HD> <save> <spec.json> <dirBase> <out.json> <seed:maxTries>[,<seed:maxTries>...]
'use strict';
const path = require('path'), fs = require('fs'); const [HD, SAVE, SPEC, DIRB, OUT, LIST] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js')); const hr = () => Number(process.hrtime.bigint()) / 1e6; const MB = b => +(b / 1048576).toFixed(1);
(async () => {
  const spec0 = JSON.parse(fs.readFileSync(SPEC, 'utf8')); const items = LIST.split(',').map(x => x.split(':').map(Number)); const out = [];
  const h = new DotHeadless({ seed: 1, quiet: true });
  for (const [seed, maxTries] of items) {
    const t0 = hr(); h.loadSave(SAVE); const dir = path.join(DIRB, 's' + seed);
    const spec = { ...spec0, seed, maxTries };
    const s = await h.run({ command: 'campaignStart', args: { ...spec, dir, overwrite: true, run: false } }); if (!s.ok) throw new Error(JSON.stringify(s.error));
    let r = null; while (true) { r = await h.run({ command: 'campaignStep', args: { tries: 100 } }); if (!r.ok) break; process.stdout.write(JSON.stringify({ seed, tries: r.tries, games: r.gamesCommitted, status: r.status }) + '\n'); if (!['paused', 'running'].includes(r.status)) break; }
    const v = await h.run({ command: 'campaignVerify', args: {} });
    const vx = await h.run({ command: 'campaignVerify', args: { replay: 'exact' } });
    const rep = await h.run({ command: 'campaignReport', args: {} });
    const row = { seed, maxTries, ok: r.ok, error: r.ok ? null : r.error, status: r.status, result: r.final && r.final.result, tries: r.tries, games: r.gamesCommitted, blocked: (h._camp && h._camp.blocked) || r.blocked || null,
      verify: v.checks ? { allOk: v.checks.every(c => c.ok), checks: v.checks.map(c => [c.name, c.ok]) } : { error: v.error },
      verifyExact: vx.checks ? { allOk: vx.checks.every(c => c.ok), checks: vx.checks.map(c => [c.name, c.ok]), replay: (vx.checks.find(c => c.name === 'replay.games') || {}).detail } : { error: vx.error },
      unmet: rep.ok ? rep.report.unmet : rep.error, sec: +((hr() - t0) / 1000).toFixed(1), maxRssMB: MB(process.resourceUsage().maxRSS * 1024) };
    out.push(row); fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); process.stdout.write('ROW ' + JSON.stringify(row) + '\n');
    await h.run({ command: 'campaignCancel', args: {} });
  }
  process.stdout.write('DONE\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
