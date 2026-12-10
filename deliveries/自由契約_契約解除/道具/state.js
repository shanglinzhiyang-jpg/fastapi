// ブラウザの試験のためのセーブ：2004年の巨人で n 試合進めて G.state を書く。node state.js <HD> <games> <out>
const path = require('path'), fs = require('fs'); const [HD, n, out] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 }); h.newSeason({ team: 'G', year: 2004, leagueYear: 2004 }); h.advanceExactGames(+n);
console.log(JSON.stringify(h.ev(`(function(){ const N = window.__game.state.npb; return { done: N.S.done, mrel: typeof window.__mrel }; })()`)));
fs.writeFileSync(out, JSON.stringify(h.G.state)); process.exit(0);
