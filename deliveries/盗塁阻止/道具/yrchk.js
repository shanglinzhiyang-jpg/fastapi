const path = require('path');
const HD = process.argv[2];
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
for (const y of [1987, 1995, 1996, 2000, 2004]) {
  const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 1 });
  try { h.newSeason({ team: 'G', year: y, leagueYear: y });
    console.log(y, JSON.stringify(h.ev(`(function(){ const N = window.__game.state.npb, T = N.L.teams.T; return { ry: hinpaYear(), el: hinpaEligible(), Sy: N.S && N.S.y, n: (T.bat||[]).length, names: (T.bat||[]).slice(0,6).map(i => N.L.players[i] && N.L.players[i].name) }; })()`)));
  } catch (e) { console.log(y, 'ERR', e.message); }
}
process.exit(0);
