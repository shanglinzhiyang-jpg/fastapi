const path = require('path'); const [HD] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 }); h.newSeason({ team: 'G', year: 2009, leagueYear: 2009 }); h.advanceExactGames(1);
console.log(h.ev(`(function(){ let e; for (let i = 0; i < 24; i++) { e = window.__intl2.run('wbc', 2009, 'm' + i).e; if (e.games.length >= 9) break; } const o = {}; for (const k of Object.keys(e)) o[k] = JSON.stringify(e[k]).length; const g = {}; for (const k of Object.keys(e.gd[0])) g[k] = e.gd.reduce((s, d) => s + JSON.stringify(d[k] == null ? null : d[k]).length, 0); return JSON.stringify({ all: JSON.stringify(e).length, o, gdKeys: g, games0: e.games.slice(0, 3), st0: e.stages[0].g.slice(0, 2), lines: e.lines }); })()`));
process.exit(0);
