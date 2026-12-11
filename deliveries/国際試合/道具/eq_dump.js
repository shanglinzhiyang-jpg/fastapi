// I2 の差の調査：node eq_dump.js <HD> <seed> <year> <team> <old:0|1> <out>
const path = require('path'), fs = require('fs'); const [HD, seed, year, team, old, out] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: +seed });
h.newSeason({ team, year: +year, leagueYear: +year });
if (+old) h.ev(`(function(){ if(window.__intl2&&window.__intl2.setOn){ window.__intl2.setOn(false); } })()`);
h.finishSeason();
const r = h.ev(`(function(){ const N=window.__game.state.npb; const Z=tmLeague(N); const I=Object.assign({},Z.intl||{}); for(const k of ['v2','mg','mgH','sel','kx']) delete I[k]; return JSON.stringify(Object.assign({},Z,{intl:I})); })()`);
fs.writeFileSync(out, r); process.exit(0);
