// ブラウザの試験のためのセーブ：1987年の阪神で n 試合進めて G.state を書く。node state.js <HD> <games> <out>
const path = require('path'), fs = require('fs'); const [HD, n, out] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 }); h.newSeason({ team: 'T', year: 1987, leagueYear: 1987 }); h.advanceExactGames(+n);
console.log(JSON.stringify(h.ev(`(function(){ const N = window.__game.state.npb; return { done: N.S.done, bass: typeof window.__bass, on: window.__bass && window.__bass.on(N) }; })()`)));
fs.writeFileSync(out, JSON.stringify(h.G.state)); process.exit(0);
