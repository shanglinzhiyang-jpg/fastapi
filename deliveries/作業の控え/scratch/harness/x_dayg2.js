const path = require('path'); const [hdir, file, n = '8'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const H = new DotHeadless({ seed: 7, quiet: true }); H.loadSave(file); const out = [];
const f = H.ev(`(dd) => { const S = CUR_N.S, G = CUR_G; const u = k => { try { return dueRounds(S, mdOf(dateOf(G, k))); } catch (e) { return 'e'; } }; return [S.done, u(dd), u(dd + 1)]; }`);
for (let i = 0; i < +n; i++) { const d = H.G.state.day, pre = f(d); const g0 = H._myGames(H._N()), done0 = H._N().S.done; const nx = H._dateOfDay(d); H._day(); out.push([nx, pre.join('/'), 'roundsPlayed=' + (H._N().S.done - done0), 'my=' + (H._myGames(H._N()) - g0)]); }
require('fs').writeSync(1, out.map(x => x.join(' ')).join('\n') + '\n'); process.exit(0);
