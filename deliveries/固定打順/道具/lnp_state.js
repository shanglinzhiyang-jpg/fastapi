// ブラウザの試験のためのセーブ：2004年ヤクルト（巨人はCPU）で n 試合進めて G.state を書く。node lnp_state.js <HD> <games> <out>
const path = require('path'), fs = require('fs'); const [HD, n, out] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 }); h.newSeason({ team: 'S', year: 2004, leagueYear: 2004 }); h.advanceExactGames(+n);
console.log(JSON.stringify(h.ev(`(function(){ const N = window.__game.state.npb; return { done: N.S.done, g: window.__lnp.status(N, 'g2004'), note: N.S.mgrNote && N.S.mgrNote.G }; })()`)).slice(0, 800));
fs.writeFileSync(out, JSON.stringify(h.G.state)); process.exit(0);
