const path = require('path'); const [hdir, file] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const H = new DotHeadless({ seed: 7, quiet: true }); H.loadSave(file); const out = [];
for (let i = 0; i < 8; i++) { const pred = H.ev('hlDayGames')(H._N(), H.G).map(x => x.r); const g0 = H._myGames(H._N()); const nx = H._dateOfDay(H.G.state.day); H._day(); out.push([nx, pred.join(','), H._myGames(H._N()) - g0]); }
require('fs').writeSync(1, JSON.stringify(out) + '\n'); process.exit(0);
