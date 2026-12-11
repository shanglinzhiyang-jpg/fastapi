const path = require('path'), fs = require('fs'); const [HD, MODS] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 });
for (const f of fs.readdirSync(MODS).filter(f => /^tm_.*\.js$/.test(f)).sort()) h.ev(fs.readFileSync(path.join(MODS, f), 'utf8'));
h.newSeason({ team: 'G', year: 2009, leagueYear: 2009 }); h.advanceExactGames(1);
console.log(h.ev(`(function(){ const out = []; for (const [k, y] of [['wbc', 2023], ['oly', 2008], ['p12', 2019]]) { const e = window.__intl2.run(k, y, 'sz').e; let ok = 0, bad = []; const I = window.__intl2._pub || null;
  const names = []; for (const L of Object.values(e.aw.L)) for (const r of L) names.push([r[0], r[1]]); for (const r of e.aw.bn) names.push([r[1], r[2]]);
  for (const [n, c] of names) { if (c === '日本') continue; const all = []; for (let i = 0; i < 26; i++) all.push(window.__intl2.oppName(c, y, i)); if (all.includes(n)) ok++; else bad.push(n + '/' + c); }
  const g = e.gd[0]; out.push(k + y + ' all=' + JSON.stringify(e).length + ' gd=' + JSON.stringify(e.gd).length + ' ok=' + ok + ' bad=' + bad.slice(0, 3).join(',') + ' sample_ob0=' + JSON.stringify(g.ob[0]) + '→' + window.__intl2.oppName(g.o, y, g.ob[0][0]) + ' jp=' + JSON.stringify(g.jp)); } return out.join('\\n'); })()`));
console.log(JSON.stringify(h.errors.slice(0, 3)));
process.exit(0);
