const path = require('path'); const [hdir, file] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const H = new DotHeadless({ seed: 7, quiet: true }); H.loadSave(file);
const N = H._N(), S = N.S; const D = H.ev('rdMD')(S, 0); const out = [];
for (let i = 0; i < 6; i++) { const dd = H.G.state.day; out.push({ next: H._dateOfDay(dd), after: H._dateOfDay(dd + 1), done: H._N().S.done, md: H._N().S.curMd, hlDay: H.ev('hlDayGames')(H._N(), H.G).length, r0: H.ev('rdMD')(H._N().S, 0) }); H._day(); }
require('fs').writeSync(1, JSON.stringify(out) + '\n'); process.exit(0);
