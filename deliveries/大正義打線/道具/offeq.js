// オフ（または対象外の年）のとき、特性のない版と同じ結果になるか：node offeq.js <HD> <year> <on|off> → 公式戦の成績のハッシュ
const path = require('path'), crypto = require('crypto');
const [HD, year, mode] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 11 });
h.newSeason({ team: 'G', year: +year });
h.ev(`(function(){ const N = window.__game.state.npb; if (${JSON.stringify(mode)} === 'off') npbCfg(N).dsd = 'off'; })()`);
h.advanceMonth(); h.advanceMonth();
const s = h.ev(`(function(){ const S = window.__game.state.npb.S, cut = a => Array.isArray(a) ? a.slice(0, 43) : a; const bs = {}, ps = {}; for (const k of Object.keys(S.bs).sort()) bs[k] = cut(S.bs[k]); for (const k of Object.keys(S.ps).sort()) ps[k] = S.ps[k]; return JSON.stringify({ bs, ps, st: S.st, done: S.done }); })()`);
console.log(JSON.stringify({ HD: path.basename(HD), year, mode, hash: crypto.createHash('sha256').update(s).digest('hex').slice(0, 16), nErr: h.errors.length })); process.exit(0);
