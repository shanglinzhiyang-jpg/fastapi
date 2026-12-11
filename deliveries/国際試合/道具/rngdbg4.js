const path = require('path'); const [HD] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const mk = () => { const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 }); h.newSeason({ team: 'G', year: 2009, leagueYear: 2009 }); h.advanceExactGames(1); return h; };
const a = mk(), b = mk(); const st = h => h.ev('JSON.stringify(window.__rng.getState())');
const out = { sameStart: st(a) === st(b) };
for (const [k, y] of [['wbc', 2023], ['p12', 2019], ['oly', 2021], ['wbc', 2009]]) { const s0 = st(a); a.ev(`window.__intl2.run('${k}', ${y}, 'rng'); 1`); out[k + y] = s0 === st(a); }
out.sameAfter = st(a) === st(b);
out.draw = a.ev('Math.random()') === b.ev('Math.random()');
console.log(JSON.stringify(out)); process.exit(0);
