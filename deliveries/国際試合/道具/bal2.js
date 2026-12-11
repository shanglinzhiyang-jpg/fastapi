// 相手国ごとの日本の勝敗。node bal2.js <HD> <MODS> <LY> <kind> <y> <n>  env OFF, SP
const path = require('path'), fs = require('fs'); const [HD, MODS, LY, KIND, Y, NN] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 });
for (const f of fs.readdirSync(MODS).filter(f => /^tm_.*\.js$/.test(f)).sort()) h.ev(fs.readFileSync(path.join(MODS, f), 'utf8'));
h.newSeason({ team: 'G', year: +LY, leagueYear: +LY }); h.advanceExactGames(1); if (process.env.OFF) h.ev('window.__intl2.setOff(' + process.env.OFF + ',' + (process.env.K || 1) + ')');
const T = {}, J = { champ: 0 };
for (let i = 0; i < +NN; i++) {
  const r = JSON.parse(h.ev(`JSON.stringify((function(){ const x = window.__intl2.run(${JSON.stringify(KIND)}, ${+Y}, '${process.env.SP || 'c'}${i}'); const e = x.e; return { champ: e.champ, g: e.games.map(g => [g.opp || g.o || g.vs, g.win ? 1 : 0, g.hs, g.as]), k0: Object.keys(e.games[0] || {}) }; })())`));
  if (r.champ) J.champ++; J.k0 = r.k0;
  for (const [o, w, a, b] of r.g) { const t = T[o] || (T[o] = [0, 0, 0, 0]); t[0] += w; t[1] += 1 - w; t[2] += a; t[3] += b; }
}
console.log(JSON.stringify({ champ: J.champ / NN, keys: J.k0, byOpp: Object.fromEntries(Object.entries(T).map(([k, v]) => [k, `${v[0]}-${v[1]} ${(v[2] / (v[0] + v[1])).toFixed(1)}:${(v[3] / (v[0] + v[1])).toFixed(1)}`])) }));
process.exit(0);
