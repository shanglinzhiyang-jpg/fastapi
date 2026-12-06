// 修正48：故障の数・部位・体の状態との関係（ヘッドレス、1シーズン）。node bdi_hl.js <headless> <out.json> <seed> [team]
const path = require('path'), fs = require('fs');
const [d, outF, seed = 48, team = 'G'] = process.argv.slice(2);
const num = v => { v = Number(v); return Number.isFinite(v) ? v : 0; };
(async () => {
  const H = new (require(path.resolve(d) + '/headless-api.js').DotHeadless)({ seed: +seed, quiet: true });
  let r = await H.run({ command: 'newSeason', args: { team } }); if (!r.ok) throw new Error('newSeason');
  r = await H.run({ command: 'finishSeason' }); const N = H._N(), B = N.bd || {}, S = N.S;
  let injN = 0, injD = 0; const parts = {}, rk = [], src = {};
  for (const [id, rec] of Object.entries(B.P || {})) { injN += num(rec.injN); injD += num(rec.injD); }
  for (const [id, O] of Object.entries(B.old || {})) for (const [k, v] of Object.entries(O.p || {})) parts[k] = (parts[k] || 0) + v;
  for (const e of (B.ev || [])) if (e.k === 'inj') { src[e.src] = (src[e.src] || 0) + 1; if (e.rk) rk.push(e.rk); }
  const pnN = ((S.pn || {}).inj || []).length;
  const out = { seed: +seed, done: S.done, injN, injD, parts, src, bdi: B.bdi || null, bdiG: B.bdiG || null, meanRawG: B.bdiG && B.bdiG.n ? B.bdiG.raw / B.bdiG.n : null, meanMul: B.bdi && B.bdi.n ? B.bdi.sum / B.bdi.n : null, meanRaw: B.bdi && B.bdi.n ? B.bdi.raw / B.bdi.n : null, rkN: rk.length, rk: rk.slice(0, 400), pnInjKept: pnN, evN: (B.ev || []).length };
  fs.writeFileSync(outF, JSON.stringify(out, null, 1));
  process.stdout.write(JSON.stringify({ ...out, rk: undefined }) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + e.stack + '\n'); process.exit(1); });
