const path = require('path'), fs = require('fs'); const [HD, MODS] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 });
for (const f of fs.readdirSync(MODS).filter(f => /^tm_.*\.js$/.test(f)).sort()) h.ev(fs.readFileSync(path.join(MODS, f), 'utf8'));
h.newSeason({ team: 'G', year: 2009, leagueYear: 2009 }); h.advanceExactGames(1);
const out = {};
for (const [k, y] of [['wbc', 2006], ['wbc', 2009], ['wbc', 2013], ['wbc', 2017], ['wbc', 2023], ['wbc', 2026], ['oly', 2008], ['oly', 2021], ['p12', 2015], ['p12', 2019], ['p12', 2024]])
  out[k + y] = JSON.parse(h.ev(`JSON.stringify((function(){ const e = window.__intl2.run('${k}', ${y}, 'sz').e; const parts = {}; for (const q of Object.keys(e)) parts[q] = JSON.stringify(e[q]).length; return { all: JSON.stringify(e).length, gd: parts.gd, stages: parts.stages, aw: parts.aw, jt: parts.jt, box: parts.box, res: e.result, ng: e.games.length }; })())`));
console.log(JSON.stringify(out)); console.log(JSON.stringify(h.errors.slice(0, 3)));
process.exit(0);
