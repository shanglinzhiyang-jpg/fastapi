// 強打者の本塁打の飛距離の試験（ヘッドレス）：node hrl_hl.js <HD> <seed> <year> <team> <out.json> [物理のモード]
// 1シーズンを進め、本塁打の記録（被本塁打の1本ずつ：8番目＝打者、22番目＝[飛距離,打球速度,角度,方向]）を打者ごとに集める。成績のハッシュも出す
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [HD, seed, year, team, out] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: +seed });
h.newSeason({ team, year: +year }); if (process.argv[7]) console.log('mode', JSON.stringify(h.setPhysicsMode({ mode: process.argv[7] })).slice(0, 200));
h.finishSeason();
const r = h.ev(`(function(){ const N = window.__game.state.npb, S = N.S, H = hrpStore(N), L = (H.y[String(S.y)] || {}).r || [], P = id => N.L.players[id];
  const B = {}; for (const rec of L) { const id = rec[8], p = P(id), nm = p ? p.n : String(id), d = rec[22] && rec[22][0], ev = rec[22] && rec[22][1]; const o = B[id] || (B[id] = { nm, team: p && p.team, rg: window.__hrl ? window.__hrl.range(p) : null, n: 0, nd: 0, min: 999, max: 0, sum: 0, evMax: 0, lz: 0, help: 0, ds: [] });
    o.n++; if (d) { o.nd++; o.min = Math.min(o.min, d); o.max = Math.max(o.max, d); o.sum += d; o.evMax = Math.max(o.evMax, ev); o.ds.push(d); } const v = rec[23]; if (v && v.in === 'lz') o.lz++; if (v && v.ac && v.ac.help) o.help++; }
  const bs = JSON.stringify(Object.keys(S.bs || {}).sort().map(k => [k, (S.bs[k] || []).slice(0, 43)])), ps = JSON.stringify(S.ps || {}), st = JSON.stringify(S.st || {});
  return { y: S.y, nHR: L.length, B, bs, ps, st }; })()`);
const hash = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const o = { HD, year, team, nHR: r.nHR, statHash: hash(r.bs + '|' + r.ps + '|' + r.st), B: r.B, nErr: h.errors.length, errors: h.errors.slice(0, 5) };
fs.writeFileSync(out, JSON.stringify(o, null, 1));
const named = Object.values(r.B).filter(x => x.rg).map(x => `${x.nm}(${x.team}) n${x.n} ${x.min}-${x.max} avg${x.nd ? (x.sum / x.nd).toFixed(1) : '-'} ev${x.evMax} lz${x.lz} help${x.help} rg${x.rg}`);
const others = Object.values(r.B).filter(x => !x.rg); const oMax = Math.max(0, ...others.map(x => x.max));
console.log(JSON.stringify({ HD, year, team, nHR: r.nHR, statHash: o.statHash, named, othersMax: oMax, nErr: o.nErr }));
process.exit(0);
