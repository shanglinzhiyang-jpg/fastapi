const path = require('path'); const [HD] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 }); h.newSeason({ team: 'G', year: 2009, leagueYear: 2009 }); h.advanceExactGames(1);
console.log(h.ev(`(function(){ const _sg = simGame; let calls = 0, changed = 0, nullAfter = 0, nullBefore = 0; simGame = function () { calls++; const b = baseballRandom; if (!b) nullBefore++; const r = _sg.apply(this, arguments); if (baseballRandom !== b) changed++; if (!baseballRandom) nullAfter++; return r; };
 const b0 = baseballRandom; let e; try { e = window.__intl2.run('wbc', 2023, 'rng'); } finally { simGame = _sg; }
 return JSON.stringify({ calls, changed, nullBefore, nullAfter, b0null: !b0, after: baseballRandom === b0 }); })()`));
process.exit(0);
