const path = require('path'), fs = require('fs'); const [HD, MODS] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 });
for (const f of fs.readdirSync(MODS).filter(f => /^tm_.*\.js$/.test(f)).sort()) h.ev(fs.readFileSync(path.join(MODS, f), 'utf8'));
h.newSeason({ team: 'G', year: 2009, leagueYear: 2009 }); h.advanceExactGames(1);
console.log(h.ev(`(function(){ const e = window.__intl2.run('oly', 2008, 'sz').e; const g = e.gd[0]; const o = {}; for (const k of Object.keys(e)) o[k] = JSON.stringify(e[k]).length; return JSON.stringify(o) + '\\n' + JSON.stringify(g) + '\\n' + JSON.stringify(e.stages[0]).slice(0, 600) + '\\n' + JSON.stringify(e.aw).slice(0, 500); })()`));
process.exit(0);
