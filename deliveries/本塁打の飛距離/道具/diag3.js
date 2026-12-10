// シーズンの最後まで（finishSeason）で、どこが違うかを見る。node diag3.js <HD> <out>
const path = require('path'), fs = require('fs'), crypto = require('crypto'); const [HD, out] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 }); h.newSeason({ team: 'G', year: 2002 });
const H = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 10);
const snap = tag => { const r = h.ev(`(function(){ const N = window.__game.state.npb, S = N.S, HS = hrpStore(N), L = (HS.y[String(S.y)] || {}).r || [];
  const kinds = {}; for (const x of L) { const k = String(x[0]).replace(/[0-9]+/g, '#').slice(0, 24); kinds[k] = (kinds[k] || 0) + 1; }
  return { done: S.done, phase: S.phase || S.ph || null, nHR: L.length, kinds, st: JSON.stringify(S.st || {}), bs: JSON.stringify(S.bs || {}), ps: JSON.stringify(S.ps || {}), keys: Object.keys(S).sort().join(',') }; })()`);
  return { tag, done: r.done, phase: r.phase, nHR: r.nHR, kinds: r.kinds, st: H(r.st), bs: H(r.bs), ps: H(r.ps), keys: H(r.keys) }; };
const L = []; h.advanceExactGames(140); L.push(snap('g140'));
for (let i = 0; i < 6; i++) { try { h.advanceExactGames(1); } catch (e) { L.push({ err: e.message }); break; } L.push(snap('more' + i)); }
h.finishSeason(); L.push(snap('finish'));
fs.writeFileSync(out, JSON.stringify(L, null, 1)); console.log(JSON.stringify(L.map(x => [x.tag, x.done, x.nHR, x.st, x.bs, x.ps]))); process.exit(0);
