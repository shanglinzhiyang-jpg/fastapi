const path = require('path'); const [HD, Y, NN] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 }); h.newSeason({ team: 'G', year: 2009, leagueYear: 2009 }); h.advanceExactGames(1);
const L = []; for (let i = 0; i < +NN; i++) L.push(JSON.parse(h.ev(`JSON.stringify((function(){ const e = window.__intl2.run('wbc', ${+Y}, 'm${i}').e; return [JSON.stringify(e).length, e.games.length, e.result]; })())`)));
L.sort((a, b) => b[0] - a[0]); console.log(Y, JSON.stringify(L.slice(0, 5)), 'over15KB:', L.filter(r => r[0] > 15360).length, '/', L.length); process.exit(0);
