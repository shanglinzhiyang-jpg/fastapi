// 一致：node eq_b.js <HD> <inject 0|1> <seed> <year> <team> [off]
const path = require('path'), fs = require('fs'), crypto = require('crypto'); const [HD, inj, seed, year, team, off] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: +seed });
if (inj === '1') h.ev(fs.readFileSync(path.join(__dirname, 'tm_O53_99_zzzbass.js'), 'utf8'));
h.newSeason({ team, year: +year, leagueYear: +year });
if (off) h.ev(`(function(){ const N=window.__game.state.npb; if(window.__bass) window.__bass.set(N,false); return 1; })()`);
h.finishSeason();
const js = h.ev('JSON.stringify(window.__game.state.npb.S)');
const m = h.ev(`(function(){ const N=window.__game.state.npb; return Object.values(N.L.players).filter(p=>p&&p.bassR).map(p=>p.n+':'+p.team); })()`);
console.log(JSON.stringify({ inj, seed, year, team, off: !!off, sha: crypto.createHash('sha256').update(js).digest('hex').slice(0, 16), marked: m, err: h.errors.length }));
process.exit(0);
