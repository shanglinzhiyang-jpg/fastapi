const path = require('path'); const [HD] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 }); h.newSeason({ team: 'G', year: 2009, leagueYear: 2009 }); h.advanceExactGames(1);
console.log(h.ev(`(function(){ const M = Math.random; const st = {}; let n = 0; Math.random = function () { n++; const s = (new Error().stack || '').split('\\n').slice(2, 6).map(x => x.trim().replace(/\\(.*engine.js:/, '(L').replace(/^at /, '')).join(' < '); st[s] = (st[s] || 0) + 1; return M(); };
 try { window.__intl2.run('wbc', 2023, 'rng'); } finally { Math.random = M; }
 return JSON.stringify({ n, top: Object.entries(st).sort((a, b) => b[1] - a[1]).slice(0, 12) }, null, 1); })()`));
process.exit(0);
