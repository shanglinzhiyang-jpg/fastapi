// ブラウザの試験のためのセーブ：1996年の中日（阪神はCPU）で n 試合進めて G.state を書く。node state.js <HD> <games> <out>
const path = require('path'), fs = require('fs'); const [HD, n, out] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 }); h.newSeason({ team: 'D', year: 1996, leagueYear: 1996 }); h.advanceExactGames(+n);
console.log(JSON.stringify(h.ev(`(function(){ const N = window.__game.state.npb; return { done: N.S.done, hy: hinpaYear(), el: hinpaEligible(), lab: [hinpaLabel(N), toraLabel(N), owaLabel(N)] }; })()`)));
fs.writeFileSync(out, JSON.stringify(h.G.state)); process.exit(0);
