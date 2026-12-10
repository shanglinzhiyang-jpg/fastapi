// 1試合ずつ進め、成績のハッシュとニュースを記録する。node diag.js <HD> <year> <team> <games> <out>
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [HD, year, team, n, out] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 });
h.newSeason({ team, year: +year }); if (process.argv[7]) h.setPhysicsMode({ mode: process.argv[7] });
const L = [];
for (let i = 0; i < +n; i++) { h.advanceExactGames(1); const r = h.ev(`(function(){ const N = window.__game.state.npb, S = N.S; return { done: S.done, st: JSON.stringify(S.st || {}), bs: JSON.stringify(S.bs || {}).length, news: (S.news || []).slice(-8).map(x => x.t), fxr: N.fxr, sns: N.sns ? { mood: N.sns.mood, nid: N.sns.nid, npN: N.sns.npN } : null }; })()`);
  L.push({ i, done: r.done, h: crypto.createHash('sha256').update(r.st).digest('hex').slice(0, 10), bs: r.bs, fxr: r.fxr, sns: r.sns, news: r.news }); }
fs.writeFileSync(out, JSON.stringify(L)); console.log('done'); process.exit(0);
