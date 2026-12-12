// 使い方: node --expose-gc --max-old-space-size=M dur.js <HD> <save> <spec.json> <dir> <out.json> <maxTries> [step=100]
const path = require('path'), fs = require('fs'); const [HD, SAVE, SPEC, DIR, OUT, MAXT, STEP] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js')); const hr = () => Number(process.hrtime.bigint()) / 1e6; const MB = b => +(b / 1048576).toFixed(1);
(async () => { const t0 = hr(); const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); const spec = JSON.parse(fs.readFileSync(SPEC, 'utf8'));
  const step = +(STEP || 100), maxT = +MAXT; const rows = []; let peakRss = 0; const iv = setInterval(() => { const r = process.memoryUsage().rss; if (r > peakRss) peakRss = r; }, 200);
  const snap = (tag, p) => { if (global.gc) { global.gc(); global.gc(); } const m = process.memoryUsage(); const row = { tag, tries: p.tries, games: p.gamesCommitted, status: p.status, heapMB: MB(m.heapUsed), rssMB: MB(m.rss), extMB: MB(m.external), sec: +((hr() - t0) / 1000).toFixed(1), pool: p.memory && p.memory.poolRecords, releases: p.memory && p.memory.releases }; rows.push(row); fs.writeFileSync(OUT, JSON.stringify({ spec, rows, peakRssMB: MB(peakRss), done: false }, null, 0)); return row; };
  let r = await h.run({ command: 'campaignStart', args: { ...spec, dir: DIR, overwrite: true, run: false } }); if (!r.ok) throw new Error(JSON.stringify(r.error));
  snap('start', r);
  while (true) { r = await h.run({ command: 'campaignStep', args: { tries: step } }); if (!r.ok) { rows.push({ tag: 'error', error: r.error }); break; } const row = snap('step', r); process.stdout.write(JSON.stringify(row) + '\n'); if (!['paused', 'running'].includes(r.status) || r.tries >= maxT) break; }
  clearInterval(iv); const v = await h.run({ command: 'campaignVerify', args: {} }); const fin = { spec, rows, peakRssMB: MB(peakRss), maxRssMB: MB(process.resourceUsage().maxRSS * 1024), final: r.final ? r.final.result : r.status, verify: v.checks ? v.checks.map(x => [x.name, x.ok]) : v.error, errors: h.errors.slice(-5), done: true };
  fs.writeFileSync(OUT, JSON.stringify(fin, null, 0)); process.stdout.write('DONE ' + JSON.stringify({ final: fin.final, verify: fin.verify, maxRssMB: fin.maxRssMB }) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
