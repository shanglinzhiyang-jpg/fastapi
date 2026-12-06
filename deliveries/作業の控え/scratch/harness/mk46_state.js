const path = require('path'); const [d, out] = process.argv.slice(2);
(async () => { const H = new (require(path.resolve(d) + '/headless-api.js').DotHeadless)({ seed: 46, quiet: true });
  await H.run({ command: 'newSeason', args: { team: 'S' } }); await H.run({ command: 'advanceMonth' }); await H.run({ command: 'advanceMonth' });
  const r = H.exportBrowserSave(out); process.stdout.write(JSON.stringify(r) + ' done=' + H._N().S.done + '\n'); process.exit(0); })().catch(e => { process.stdout.write('ERR ' + e.stack + '\n'); process.exit(1); });
