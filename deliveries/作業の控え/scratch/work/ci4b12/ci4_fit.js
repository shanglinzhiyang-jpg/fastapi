// CI4 本体B-1 の係数合わせ（計画 deliveries/CI4/本体B/CI4_BODY_B_PLAN.md §7.3・§7.8）。書いた時刻はファイルの保存の時刻を見ること。
// 版2（本体B-1-2、計画 CI4_BODY_B12_PLAN.md §3）：--start <K の JSON> で、はじめの値を v0 でなく渡した係数にできる（K0 に重ねる）。照合は組み立ての係数 _test.K で行う
//   （場面を書いた組み立ての評価の係数。版1 は B1K0〔_test.K＝K0〕だったので K0 で照合していた。同じ組み立てなら版1と同じ照合）。全部の係数を <out>_Kfull.json にも書く。探し方・止め方は版1と同じ。版1は ci4_fit.v1.js。
// node --max-old-space-size=6000 ci4_fit.js <headlessDir（B1K0：_test.evaluate(v,K) のある組み立て）> <out.json> <cap1.jsonl.gz> [cap2 …] [--probe] [--rounds 4]
//  ・ci4_cal.js --capture が書いた場面（_test.view の写し・実投球 q・結果の印 q.k・合意した狙い agr・照合の値 chk）を読む。
//  ・照合：読みなおした view で、着いた所の6区分（v0 の係数）が書いたときの値 chk と同じか（差の最大）。速い道（model→term→rowsAt の根のカウントの行）が
//    _test.evaluate(v,K).R0 と同じか（200 場面）。合わなければ止める。
//  ・損失：(1) act＝着いた所の反応の6区分の対数損失（rowsAt の根のカウントの行、混ぜない）。(2) agr＝合意した狙いの6区分の対数損失（aggOf で実行のばらつきを混ぜる）。
//  ・合わせ方（§7.8）：act の損失で wb・wp・chase・whiffOut・whiffIn・swingSlope・foulOut・foulIn・calledOut・obsW を座標ごとに探す。そのあと、それを固定して、
//    agr の損失で sd0・sdCtl・sdFat・sdSense を探す（実行のばらつきの係数は着いた所の行に効かないため）。1つの係数ごとに、いまの値に「目安の大きさ × (±0.5・±0.25・±0.1・±0.04)」を
//    足した値を試し、損失が 1e-6 より下がれば動かす。全部の係数を1周で1回。損失の下がりが 1e-5 より小さい周で止める（最大 --rounds 周）。範囲の外には動かさない。
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const a = process.argv.slice(2), flags = new Set(a.filter(x => x.startsWith('--'))), opt = (k, d) => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : d; };
const pos = a.filter((x, i) => !x.startsWith('--') && !(i > 0 && (a[i - 1] === '--rounds' || a[i - 1] === '--start')));
const [hd, outF, ...caps] = pos; const ROUNDS = Number(opt('rounds', 4)), PROBE = flags.has('--probe');
if (!hd || !outF || !caps.length) { console.error('usage: node ci4_fit.js <hd> <out.json> <cap.jsonl.gz>… [--probe] [--rounds 4]'); process.exit(2); }
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const CLS = { ball: 0, strike: 1, swing: 2, foul: 3, hbp: 4, inplay: 5 }, EPS = 1e-6;
// 係数の目安の大きさと範囲（v0 の値のまわり。範囲は式が意味を持つ所）
const SPEC = {
  wb: { s: 100, lo: 20, hi: 2000 }, wp: { s: 150, lo: 20, hi: 2000 }, chase: { s: 0.08, lo: 0.02, hi: 0.6 }, whiffOut: { s: 0.03, lo: -0.1, hi: 0.3 }, whiffIn: { s: 0.02, lo: -0.15, hi: 0.15 },
  swingSlope: { s: 0.01, lo: -0.05, hi: 0.1 }, foulOut: { s: 0.03, lo: -0.15, hi: 0.2 }, foulIn: { s: 0.02, lo: -0.15, hi: 0.15 }, calledOut: { s: 0.01, lo: 0, hi: 0.1 }, obsW: { s: 0.04, lo: 0, hi: 0.3 },
  sd0: { s: 0.04, lo: 0.05, hi: 0.3 }, sdCtl: { s: 0.001, lo: 0, hi: 0.006 }, sdFat: { s: 0.06, lo: 0, hi: 0.4 }, sdSense: { s: 0.02, lo: 0, hi: 0.12 } };
const GA = ['wb', 'wp', 'chase', 'whiffOut', 'whiffIn', 'swingSlope', 'foulOut', 'foulIn', 'calledOut', 'obsW'], GB = ['sd0', 'sdCtl', 'sdFat', 'sdSense'], STEPS = [-0.5, -0.25, -0.1, -0.04, 0.04, 0.1, 0.25, 0.5];
const t0 = process.hrtime.bigint(), sec = () => Number((process.hrtime.bigint() - t0) / 1000000n) / 1000;
(async () => {
  const H = new DotHeadless({ seed: 1, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'G' } });
  const T = H.ev('CI4SH_API')._test; if (!T || !T.K0 || typeof T.rowsAt !== 'function') throw new Error('_test.K0・rowsAt が無い（B1K0 の組み立てを使うこと）');
  const K0 = Object.assign({}, T.K0), KC = Object.assign({}, T.K || T.K0), SJ = opt('start', null);
  const KS = SJ ? Object.assign({}, K0, (j => j.K || j)(JSON.parse(fs.readFileSync(SJ, 'utf8')))) : Object.assign({}, K0);
  for (const p of Object.keys(K0)) if (!Number.isFinite(KS[p])) throw new Error('はじめの値が数でない ' + p);
  // 場面を読む
  const SC = [], perFile = {}; let bad = { noQ: 0, badK: 0, badJZ: 0, typeMis: 0 };
  for (const f of caps) {
    const txt = zlib.gunzipSync(fs.readFileSync(f)).toString('utf8'); let n = 0;
    for (const line of txt.split('\n')) { if (!line) continue; const o = JSON.parse(line); n++;
      const q = o.q; if (!q) { bad.noQ++; continue; } const k = CLS[q.k]; if (k == null) { bad.badK++; continue; }
      if (!Number.isInteger(q.j) || !Number.isInteger(q.z) || q.j < 0 || q.j >= o.types.length || q.z < 0 || q.z > 12) { bad.badJZ++; continue; }
      if (o.types[q.j] !== q.t) { bad.typeMis++; continue; }
      o.est = Float64Array.from(o.est); SC.push({ v: o, k, id: q.j * 13 + q.z, agr: o.agr && Number.isInteger(o.agr.j) && o.agr.j >= 0 && o.agr.j < o.types.length && o.agr.z >= 0 && o.agr.z < 13 ? o.agr.j * 13 + o.agr.z : -1, chk: o.chk, src: `${o.y}-${o.team}-${o.seed}` }); }
    perFile[path.basename(f)] = n;
  }
  console.log('LOAD', SC.length, JSON.stringify(bad), sec() + 's');
  // 速い道
  const rootRow = (v, K) => { const M = T.model(v, K), Tm = T.term(v, M); return { M, R0: T.rowsAt(v, M, Tm, v.b, v.s, K) }; };
  const act6 = (R, id) => { const k = id * 10; return [R[k], R[k + 1], R[k + 2], R[k + 3], R[k + 4], R[k + 5] + R[k + 6] + R[k + 7]]; };
  const nll = (p, k) => { let s = 0; for (const x of p) s += Math.max(0, x); return -Math.log(Math.max(EPS, Math.max(0, p[k]) / (s || 1))); };
  // 照合
  let chkN = 0, chkMax = 0, fastN = 0, fastMax = 0;
  for (const c of SC) if (Array.isArray(c.chk)) { const p = act6(rootRow(c.v, KC).R0, c.id); chkN++; for (let i = 0; i < 6; i++) chkMax = Math.max(chkMax, Math.abs(p[i] - c.chk[i])); }
  for (let i = 0; i < SC.length && fastN < 200; i += Math.max(1, Math.floor(SC.length / 200))) { const c = SC[i], R = T.evaluate(c.v, KC), F = rootRow(c.v, KC).R0; fastN++; for (let t = 0; t < F.length; t++) fastMax = Math.max(fastMax, Math.abs(F[t] - R.R0[t])); }
  console.log('CHECK chk', chkN, chkMax.toExponential(2), 'fast', fastN, fastMax.toExponential(2));
  const check = { chkN, chkMax, fastN, fastMax, ok: chkN > 0 && chkMax < 1e-4 && fastMax < 1e-12 };
  if (!check.ok) { fs.writeFileSync(outF, JSON.stringify({ check, bad, perFile, n: SC.length, stop: '照合が合わない' }, null, 1)); console.log('FIT_STOP check'); process.exit(1); }
  // 損失
  let nEval = 0;
  const lossAct = K => { nEval++; let s = 0; for (const c of SC) s += nll(act6(rootRow(c.v, K).R0, c.id), c.k); return s / SC.length; };
  const SA = SC.filter(c => c.agr >= 0);
  const lossAgr = K => { nEval++; let s = 0; for (const c of SA) { const { M, R0 } = rootRow(c.v, K), E = c.v.types.map((_, j) => T.execOf(c.v, M, j, K)); s += nll(T.reactOf(T.aggOf(c.v, R0, E), c.agr), c.k); } return s / SA.length; };
  const bySrc = (K, fn, set) => { const g = {}; for (const c of set) (g[c.src] = g[c.src] || []).push(c); const o = {}; for (const [k, L] of Object.entries(g)) { let s = 0; for (const c of L) s += fn(c, K); o[k] = { n: L.length, loss: s / L.length }; } return o; };
  const oneAct = (c, K) => nll(act6(rootRow(c.v, K).R0, c.id), c.k), oneAgr = (c, K) => { const { M, R0 } = rootRow(c.v, K), E = c.v.types.map((_, j) => T.execOf(c.v, M, j, K)); return nll(T.reactOf(T.aggOf(c.v, R0, E), c.agr), c.k); };
  const L0a = lossAct(K0), L0g = lossAgr(K0); console.log('V0 act', L0a.toFixed(6), 'agr', L0g.toFixed(6), 'n', SC.length, SA.length, sec() + 's');
  if (PROBE) { fs.writeFileSync(outF, JSON.stringify({ probe: true, check, bad, perFile, n: SC.length, nAgr: SA.length, v0: { act: L0a, agr: L0g }, secPerEval: sec() / Math.max(1, nEval) }, null, 1)); console.log('FIT_PROBE_DONE'); process.exit(0); }
  const search = (K, keys, fn, L) => {
    const hist = [];
    for (let r = 1; r <= ROUNDS; r++) { const Lr = L;
      for (const p of keys) { const sp = SPEC[p]; let best = null;
        for (const c of STEPS) { const x = K[p] + c * sp.s; if (x < sp.lo || x > sp.hi) continue; const K2 = Object.assign({}, K, { [p]: x }), L2 = fn(K2); if (L2 < L - 1e-6 && (!best || L2 < best.L)) best = { x, L: L2 }; }
        if (best) { hist.push({ r, p, from: K[p], to: best.x, L: best.L }); K[p] = best.x; L = best.L; console.log('MOVE', r, p, best.x, L.toFixed(6), sec() + 's'); } }
      console.log('ROUND', r, L.toFixed(6), 'gain', (Lr - L).toExponential(2)); if (Lr - L < 1e-5) break; }
    return { K, L, hist };
  };
  const K = Object.assign({}, KS), LSa = SJ ? lossAct(K) : L0a, LSg = SJ ? lossAgr(K) : L0g; if (SJ) console.log('START act', LSa.toFixed(6), 'agr', LSg.toFixed(6), sec() + 's');
  const A = search(K, GA, lossAct, LSa), L1g0 = lossAgr(K), B = search(K, GB, lossAgr, L1g0);
  const out = { check, bad, perFile, n: SC.length, nAgr: SA.length, v0: { K: K0, act: L0a, agr: L0g, actBySrc: bySrc(K0, oneAct, SC), agrBySrc: bySrc(K0, oneAgr, SA) },
    fit: { K, act: A.L, agrAfterA: L1g0, agr: B.L, actBySrc: bySrc(K, oneAct, SC), agrBySrc: bySrc(K, oneAgr, SA) }, start: SJ ? { file: path.basename(SJ), K: KS, act: LSa, agr: LSg } : null, checkK: KC, moves: { act: A.hist, agr: B.hist }, rounds: ROUNDS, evals: nEval, sec: sec() };
  fs.writeFileSync(outF, JSON.stringify(out, null, 1)); fs.writeFileSync(outF.replace(/\.json$/, '') + '_K.json', JSON.stringify(Object.fromEntries(Object.keys(K0).filter(p => K[p] !== K0[p]).map(p => [p, K[p]])), null, 1)); fs.writeFileSync(outF.replace(/\.json$/, '') + '_Kfull.json', JSON.stringify(K, null, 1));
  console.log('FIT act', L0a.toFixed(6), '->', A.L.toFixed(6), 'agr', L0g.toFixed(6), '->', B.L.toFixed(6), 'evals', nEval, sec() + 's'); console.log('FIT_DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
