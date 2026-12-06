const path = require('path'); const { DotHeadless } = require(path.resolve(process.argv[2]) + '/headless-api.js');
(async () => { const H = new DotHeadless({ seed: 41, quiet: true }); await H.run({ command: 'loadSave', args: { path: process.argv[3] } }); H._act();
  H.HOOKS.forEach((f, i) => console.log(i, String(f).replace(/\s+/g, ' ').slice(0, 160))); process.exit(0); })().catch(e => { console.error(e); process.exit(1); });
