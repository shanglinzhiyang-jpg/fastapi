// I2 の追加（設定を1日進めてから変える）：node eq_i1.js <HD> <seed> <year> <team> [old]
const path = require('path'), crypto = require('crypto'); const [HD, seed, year, team, old] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: +seed });
h.newSeason({ team, year: +year, leagueYear: +year });
if (old) h._advance(N => num1(N), 3); function num1(N){ return !!(N && N.S); }
let setOld = null;
if (old) setOld = h.ev(`(function(){ const N=window.__game.state.npb; if(window.__intl2&&window.__intl2.setOn){ window.__intl2.setOn(false); return "set:"+tmLeague(N).intl.v2; } return 'none'; })()`);
h.finishSeason();
const r = h.ev(`(function(){ const N=window.__game.state.npb; const Z=tmLeague(N); const I=Object.assign({},Z.intl||{}); const extra=[]; for(const k of ['v2','mg','mgH','sel','kx']) if(k in I){ extra.push(k); delete I[k]; }
 return JSON.stringify({S:JSON.stringify(N.S), L:JSON.stringify(Object.assign({},Z,{intl:I})), intlFull:JSON.stringify(Z.intl||{}), extra, rng: window.__rng&&window.__rng.getState? JSON.stringify(window.__rng.getState()):'' }); })()`);
const o = JSON.parse(r); const sh = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
console.log(JSON.stringify({ HD: path.basename(HD), seed, year, team, old: !!old, setOld, shaS: sh(o.S), shaL: sh(o.L), shaIntlFull: sh(o.intlFull), extra: o.extra, rng: sh(o.rng), err: h.errors.length, errs: h.errors.slice(0, 3) }));
process.exit(0);
