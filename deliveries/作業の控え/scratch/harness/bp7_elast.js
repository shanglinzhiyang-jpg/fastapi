// P6：写像の飛びの換算（BPM_K.carryPerLn）の確かめ。旧方式の本塁打の倍率に対する物理の本塁打の反応 η が 1 に近いか
// node bp7_elast.js <headless> <out.json> [seed=102] [days=12]
// 同じ打球（打ち出しは同じ）で、倍率の残り hrRes を ±0.2 ずらしたときの本塁打の数から η＝ln(HR(+0.2)/HR(−0.2))/0.4（旧方式では 1）。
// 合格の基準（試験の前に決めた）：今の換算で 0.8 ≤ η ≤ 1.25。参考に P4・P5 の換算（1/0.035）の η も出す
const path = require('path'), fs = require('fs');
const [hd, outF, seedA, daysA] = process.argv.slice(2); const SEED = +seedA || 102, DAYS = +daysA || 12;
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
(async () => {
  const H = new DotHeadless({ seed: SEED, quiet: true });
  let r = await H.run({ command: 'newSeason', args: { team: 'G' } }); if (!r.ok) throw new Error('ns');
  r = await H.run({ command: 'setPhysicsMode', args: { mode: 'physics-v1' } }); if (!r.ok) throw new Error('mode');
  H._act(); const BP = H.ev('BP'), BPM = H.ev('BPM'), bp2Park = H.ev('bp2Park'), K = BPM.K, cpl0 = K.carryPerLn, LIM = K.lim.carry;
  if (BPM.VER.map >= 5) { // P6.1（map 5）：本塁打の倍率はパワー（打球の生成の打球の速さ）へ入るので、記録の打ち出しを使いなおす方法では測れない。決まった入力（ce_sens と同じ乱数・投球の位置）で打球を作りなおして測る
    const gen = H.ev('bp2Generate'), BP3 = H.ev('BP3'), ppl = K.powPerLn, NN = 12000, FIELD = {}; for (const p of ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF']) FIELD[p] = { id: 'F' + p, ab: {}, apt: 1 };
    const mb = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const hrN = (pow, dPow) => { let c = 0; for (let i = 0; i < NN; i++) { const q = mb(9001 + i * 7919), u = 0.15 + 0.7 * q(), v = 0.15 + 0.7 * q(), side = i % 2 ? 'L' : 'R';
      const g = gen({ b: { pow, con: 50, bct: 50, trajX: 50, pull: 50, spd: 50, lin: 50, swg: 50, trtFix: 'mid', id: 'B' }, p: { gb: 50 }, q: { u, v }, side, swing: '', stuff: 0, map: { ok: true, dCon: 0, dPow, dTh: 0, carry: 0 } }, mb(1000003 * (i + 1) + 17));
      const res = BP3.resolve({ launch: { v: g.v, th: g.th, ph: g.ph, back: g.back, side: g.side }, geo: BP.PARK_STD, fielders: FIELD, batter: { id: 'B', ab: { spd: 50 } }, side, runners: [null, null, null], outs: 0, shift: '', hitRun: false, pull: 50, key: ['el', String(i)] });
      if (BP3.physCode(res) === 'HR') c++; } return c; };
    const rows = [50, 70].map(pow => { const m = hrN(pow, -0.2 * ppl), z = hrN(pow, 0), pl = hrN(pow, 0.2 * ppl); return { pow, hrMinus: m, hr0: z, hrPlus: pl, eta: +(Math.log(pl / m) / 0.4).toFixed(3) }; });
    const pass = rows.every(x => x.eta >= 0.8 && x.eta <= 1.25);
    const R = { id: 'BP7-18', d: `写像の版 ${BPM.VER.map}：本塁打の倍率のパワーへの換算 powPerLn（今 ${ppl}）：決まった入力（${NN} 球・標準の球場・パワー 50 と 70）で、旧方式の本塁打の倍率 ±20%（ln ±0.2）に当たるパワーの写像で、物理の本塁打の反応 η が 0.8〜1.25（旧方式は 1）`, st: pass ? 'PASS' : 'FAIL', v: { map: BPM.VER.map, powPerLn: ppl, rows } };
    fs.writeFileSync(outF, JSON.stringify({ R: [R] }, null, 1)); console.log(`${R.st} ${R.id} ${R.d} ${JSON.stringify(R.v)}`); process.exit(0);
  }
  const recs = [];
  for (let d = 0; d < DAYS; d++) { r = await H.run({ command: 'advanceGames', args: { n: 1 } }); if (!r.ok) throw new Error('adv'); H._act(); const N = H._N(), lg = H.ev('BP2_S.log') || [];
    for (const e of lg) { if (e.kind !== 'R' || !e.gen || !e.map || !e.map.ok || e.gen.th < 8) continue; const P = e.map.parts || {}; let geo; try { geo = bp2Park(N, e.home, N.S).geo; } catch (x) { continue; }
      recs.push({ g: e.gen, raw: (P.carryHr || 0) + (P.carryPosture || 0) + (P.carryEnv || 0) + (P.carryAc || 0), carry: e.map.carry, over: !!(e.phys && e.phys.over), geo }); }
    H.ev('BP2_S.log.length=0'); }
  const over = (x, c) => { const geo = BPM.geo(x.geo, { carry: c }, x.g.ph); return BP.fly(BP.launch(x.g.vKmh / 3.6, BP.U.deg2rad(x.g.th), BP.U.deg2rad(x.g.ph), { back: x.g.back, side: x.g.side }), geo).summary.end === 'over'; };
  const clip = v => v < -LIM ? -LIM : v > LIM ? LIM : v;
  let same = 0; for (const x of recs) if (over(x, x.carry) === x.over) same++;
  const eta = cpl => { const n = {}; for (const dl of [-0.2, 0, 0.2]) { let c = 0; for (const x of recs) if (over(x, clip(x.raw * cpl / cpl0 + cpl * dl))) c++; n[dl] = c; } return { cpl: +cpl.toFixed(3), hrMinus: n[-0.2], hr0: n[0], hrPlus: n[0.2], eta: +(Math.log(n[0.2] / n[-0.2]) / 0.4).toFixed(3) }; };
  const cur = eta(cpl0), old = eta(1 / 0.035);
  const ok = same === recs.length || same >= recs.length - 2;
  const pass = ok && cur.eta >= 0.8 && cur.eta <= 1.25;
  const R = { id: 'BP7-18', d: `写像の飛びの換算 carryPerLn（今 ${cpl0} m）：同じ打球（種${SEED}・${DAYS}日・空中の打球 ${recs.length}）で、旧方式の本塁打の倍率に対する物理の本塁打の反応 η が 0.8〜1.25（旧方式は 1）。参考に P4・P5 の換算 28.6 m の η`, st: pass ? 'PASS' : 'FAIL', v: { n: recs.length, recomputeSame: same, current: cur, p5: old } };
  fs.writeFileSync(outF, JSON.stringify({ R: [R] }, null, 1)); console.log(`${R.st} ${R.id} ${R.d} ${JSON.stringify(R.v)}`); process.exit(0);
})().catch(e => { console.log('FAIL BP7-18 例外', e.stack); process.exit(1); });
