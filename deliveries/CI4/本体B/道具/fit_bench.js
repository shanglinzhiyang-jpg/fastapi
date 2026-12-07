// ci4_fit.js の損失1回の時間を測る（読むだけ・判定に使わない）。node fit_bench.js <hd> <cap.jsonl.gz> <n>
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const [hd, cap, nA] = process.argv.slice(2), NMAX = +nA || 3000;
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const CLS = { ball: 0, strike: 1, swing: 2, foul: 3, hbp: 4, inplay: 5 }, EPS = 1e-6, hr = () => Number(process.hrtime.bigint() / 1000000n) / 1000;
(async () => {
  const H = new DotHeadless({ seed: 1, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'G' } });
  const T = H.ev('CI4SH_API')._test, K0 = Object.assign({}, T.K0), SC = [];
  const txt = zlib.gunzipSync(fs.readFileSync(cap)).toString('utf8');
  for (const line of txt.split('\n')) { if (!line || SC.length >= NMAX) continue; const o = JSON.parse(line), q = o.q; o.est = Float64Array.from(o.est); SC.push({ v: o, k: CLS[q.k], id: q.j * 13 + q.z, agr: o.agr ? o.agr.j * 13 + o.agr.z : -1 }); }
  const rootRow = (v, K) => { const M = T.model(v, K), Tm = T.term(v, M); return { M, R0: T.rowsAt(v, M, Tm, v.b, v.s, K) }; };
  let t = hr(), s = 0; for (const c of SC) { const R = rootRow(c.v, K0).R0; s += R[c.id * 10]; } const ta = (hr() - t) / SC.length;
  t = hr(); for (const c of SC) { const { M, R0 } = rootRow(c.v, K0), E = c.v.types.map((_, j) => T.execOf(c.v, M, j, K0)); T.reactOf(T.aggOf(c.v, R0, E), c.agr); } const tg = (hr() - t) / SC.length;
  console.log('BENCH n', SC.length, 'act ms/scene', (ta * 1000).toFixed(3), 'agr ms/scene', (tg * 1000).toFixed(3), 'mem MB', Math.round(process.memoryUsage().rss / 1e6), 'estLen', SC[0].v.est.length);
  process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
