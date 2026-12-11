const path = require('path'); const HD = process.argv[2];
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 62 });
h.newSeason({ team: 'G', year: 2009, leagueYear: 2009 });
console.log(h.ev(`(function(){ const N=window.__game.state.npb; return JSON.stringify({ md:N.S.curMd, done:N.S.done, ih:(N.IH||[]).map(e=>[e.y,e.kind,e.result,!!e.v2]), ev:Object.keys(N.S.ev||{}), intl:Object.keys(tmLeague(N).intl||{}) }); })()`));
process.exit(0);
