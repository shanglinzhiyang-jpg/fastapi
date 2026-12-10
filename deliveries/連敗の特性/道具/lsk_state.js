// ブラウザの試験のためのセーブ：2019年のヤクルトで、連敗の途中まで進めて G.state を書く。node lsk_state.js <HD> <games> <out>
const path = require('path'), fs = require('fs'); const [HD, n, out] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 }); h.newSeason({ team: 'S', year: 2019, leagueYear: 2019 }); h.advanceExactGames(+n);
console.log(JSON.stringify(h.ev(`(function(){ const N = window.__game.state.npb; return { st: N.S.st.S, status: window.__lsk.status(N, 's2019') }; })()`)));
fs.writeFileSync(out, JSON.stringify(h.G.state)); process.exit(0);
