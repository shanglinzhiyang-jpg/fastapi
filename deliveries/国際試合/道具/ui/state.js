// ブラウザの試験のためのセーブ：2009年の巨人（監督の成績がよい）→ 2009年WBC（代表監督）＋五輪2021・プレミア12 2019・強化試合を記録、2013年WBCの代表監督を受ける。node state.js <HD> <out>
const path = require('path'), fs = require('fs'); const [HD, out] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 141 }); h.newSeason({ team: 'G', year: 2009, leagueYear: 2009 });
h.ev(`(function(){ const N=window.__game.state.npb; N.mgr.hist=[{y:2007,t:'G',w:88,l:52,rank:1,lc:1,jp:1},{y:2008,t:'G',w:85,l:55,rank:1,lc:1,jp:0}]; return 1; })()`);
h.advanceExactGames(3);
const r = h.ev(`(function(){ const I=window.__intl2; I.run('oly',2021,'ui1'); I.run('p12',2019,'ui1'); I.run('kyoka'); I.decide(2013,'wbc'); const N=window.__game.state.npb;
  return JSON.stringify({ ih:(N.IH||[]).map(e=>[e.y,e.kind,e.result,!!e.v2,e.mgr&&e.mgr.st]), kx:(I.kx()||[]).length, mg2013:I.mg('2013:wbc') }); })()`);
console.log(r, 'errors', h.errors.length); fs.writeFileSync(out, JSON.stringify(h.G.state)); process.exit(0);
