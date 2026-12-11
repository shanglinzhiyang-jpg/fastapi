const path = require('path'); const [HD] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 }); h.newSeason({ team: 'G', year: 2009, leagueYear: 2009 }); h.advanceExactGames(2);
console.log(h.ev(`JSON.stringify(Object.keys(window.__game.state.npb.S).map(k => k + ':' + JSON.stringify(window.__game.state.npb.S[k]).length))`));
process.exit(0);
