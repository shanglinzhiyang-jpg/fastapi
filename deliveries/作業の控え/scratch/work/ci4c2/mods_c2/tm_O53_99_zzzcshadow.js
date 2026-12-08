// ===== BASEBALL PHYSICS 1.0 — P2（shadow）：打球の生成・旧判定との並行の記録・診断 =====
// 仕様書 02・05・20・30・56・60・61 章。P1 の物理（BP：tm_O53_99_zzzbphys.js）を使う。
// ・モード：legacy（既定。新しい計算も乱数も記録もしない）／shadow（試合の結果は legacy と完全に同じ。インプレーの打球ごとに「物理で計算したらどうなったか」を横で記録する）。
//   physics-v1（P3-2）：物理で打球の結果を決める（選んだ人だけ。反映は tm_O53_99_zzzephys.js の bp3Apply）。shadow と同じ記録もする。
// ・shadow の打球は、legacy の結果（安打・凡打・本塁打）を見ずに、打つ前に決まっている材料（打者・投手・投球の位置と球種・カウント・打撃の方針）だけから作る。
//   legacy の結果は、作ったあとで「くらべるため」だけに記録する（結果を先に決めて物理を合わせることはしない）。
// ・乱数は物理専用の流れ（shadow）。材料は 試合の種・表裏・回・守る側の投球数・打者・投手。ゲームの乱数は1回も引かない。
// ・記録はこのモジュールの中のメモリだけ（セーブには入れない）。セーブに入るのはモードの1項目（N.bpMode）だけで、legacy のときは項目そのものを置かない。
// ・legacy のときは leadResponse を包まない（もとの関数のまま）。shadow・physics-v1 を選んだときだけ包み、legacy に戻すと元にもどす。
const BP2_VER = Object.freeze({ model: 'bp-1.0-p2', gen: 3, schema: 1 }); // gen 3（P6.1）：打球の速さの上のすそを指数の形にし、ミート・バットコントロールを「芯を外した打球」の持ち上げにした（P6.1 の計画・台帳）。gen 2（P6）：打ち出しの角度の中心・ばらつきを校正。model は shadow のセーブの版なので変えない（shadow は試合の結果を変えない）
const BP2_MODES = Object.freeze(['legacy', 'shadow', 'physics-v1']);
// 打球の生成の係数（仕様書05・30章の初期案から。実測ではない。P6 で角度の中心・ばらつき、P6.1 で生成の形（G3）を legacy の総合成績・能力への反応に合わせて校正した：tm_O53_99_zzzical.js の台帳）
// G3（P6.1）：
//  ・芯への近さ q0＝qMean＋qSd·n1−qEdge·コースのはし−qStuff·球の質。ミート・バットコントロール c（ミート換算）は、芯を外した打球（q0＜qT）だけを
//    tanh(kM·c/50)·(qT−q0) だけ持ち上げる（下げる）。芯に近い打球（本塁打になりうる打球）はほとんど変わらない → ミートは BABIP に効き、本塁打にほとんど効かない。
//  ・打球の速さ＝vTop·(vLo＋vHi·qc)＋すそ。すそは n2＞0 で尺度 vUp の指数（ラプラスの上半分。順位を保つ変換）、n2＜0 で標準偏差 vDn の正規。
//    上のすそが指数なので、パワー・飛び・球場の差は本塁打に「場所によらず同じ倍率」で効く（P6 は正規のすそで、低い環境ほど急・パワーの弾性 約3）。
//  ・打撃の方針（旧方式の leadResponse の本塁打の倍率 強振 1.42・軽打 0.6、軽打の接触 +0.012）は、パワー換算・ミート換算で同じ大きさを入れる。
//    パワーの弾性が1なので、パワー換算 ln(倍率)÷(1.38/50) で旧方式と同じ倍率になる。
const BP2_LN_POW = 1.38 / 50; // 旧方式の本塁打のパワーの傾き（buildMatchup の pHR：exp(1.38·(bpow−50)/50)）
const BP2_GEN = Object.freeze({
  qMean: 0.5, qSd: 0.17, qEdge: 0.10, qStuff: 0.04,
  kM: 1, qT: 0.6, bctCon: 0.12, conSwing: 12, // kM：P6.1 で 0.5→1（写像 map 5 の校正の組の40日の試合で選んだ。台帳 BP61_CAL）。 ミート換算：バットコントロール 1 ＝ミート 0.12（旧方式の bcon の式）、軽打 ＋12（旧方式の m.contact の ＋0.012 ＝ミート 12）
  vBase: 155, vPow: 0.36, vLo: 0.8, vHi: 0.2, vUp: 12, vDn: 10, vMin: 25, vMax: 190, // km/h
  powSwingP: +(Math.log(1.42) / BP2_LN_POW).toFixed(3), powSwingC: +(Math.log(0.6) / BP2_LN_POW).toFixed(3), // パワー換算（強振 ＋12.7・軽打 −18.5）
  thBase: 16, thTraj: 0.25, thGo: 60, thPitGb: 0.15, thHeight: 14, thSdMax: 33, thSdMin: 10, thSdLo: 10, thLd: 10, thMin: -70, thMax: 85, // 度
  phPull: 8, phPullAb: 0.25, phIn: 10, phSd: 20, phMax: 80, // 度
  spBack0: 900, spBackTh: 40, spBackMin: -1800, spBackMax: 3600, spBackSd: 300, spSide: 18, // rpm
});
const BP2_TYPE = th => th < 10 ? 'GB' : th < 25 ? 'LD' : th < 50 ? 'FB' : 'PU'; // ゴロ・ライナー・フライ・内野フライ（打ち出しの角度の区分）
const bp2Clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const bp2Num = (x, d) => { const v = Number(x); return Number.isFinite(v) ? v : d; };
function bp2Norm(r) { let u = r(); if (u < 1e-12) u = 1e-12; const v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
// erfc（Numerical Recipes の erfcc：相対誤差 1.2e-7 未満）。bp2UpT(n)：正規乱数 n（＞0）を、P(N＞n)＝0.5·exp(−t) となる t に直す（上のすそが尺度1の指数。順位は変わらない）
function bp2Erfc(x) { const z = Math.abs(x), t = 1 / (1 + 0.5 * z); const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return x >= 0 ? r : 2 - r; }
const bp2UpT = n => -Math.log(Math.max(1e-300, bp2Erfc(n / Math.SQRT2)));
// 打球を作る。inp：打つ前に決まっている材料だけ。rnd：物理専用の乱数（0以上1未満）
function bp2Generate(inp, rnd) {
  const G = BP2_GEN, b = inp.b || {}, p = inp.p || {}, q = inp.q || {};
  const ab = k => { try { return typeof abv === 'function' ? bp2Num(abv(b, k), 50) : bp2Num(b[k], 50); } catch (e) { return 50; } };
  const pab = k => { try { return typeof abv === 'function' ? bp2Num(abv(p, k), 50) : bp2Num(p[k], 50); } catch (e) { return 50; } };
  let tr = 'mid'; try { if (typeof trtOf === 'function') tr = trtOf(b) || 'mid'; } catch (e) { }
  const T = (typeof TRT !== 'undefined' && TRT[tr]) || { go: 0, ld: 0.364 };
  const n1 = bp2Norm(rnd), n2 = bp2Norm(rnd), n3 = bp2Norm(rnd), n4 = bp2Norm(rnd), n5 = bp2Norm(rnd);
  const u = bp2Num(q.u, 0.5), v = bp2Num(q.v, 0.5), edge = Math.min(1, Math.hypot(u - 0.5, v - 0.5) / 0.5);
  const swing = inp.swing || '', side = inp.side === 'L' ? 'L' : 'R', pullDir = side === 'R' ? -1 : 1;
  const stuff = bp2Num(inp.stuff, 0);
  // P4：能力・特殊能力・場面・配球の写像（tm_O53_99_zzzgmap.js の BPM.map）。ないとき（P2・P3 の単体試験など）は足さない
  const M = inp.map && inp.map.ok ? inp.map : null, dCon = M ? bp2Num(M.dCon, 0) : 0, dPow = M ? bp2Num(M.dPow, 0) : 0, dTh = M ? bp2Num(M.dTh, 0) : 0;
  // 芯への近さ（0〜1）：コースのはし・球の質で下がる。ミート・バットコントロール（ミート換算 c）は芯を外した打球だけを持ち上げる（G3）
  const q0 = G.qMean + G.qSd * n1 - G.qEdge * edge - G.qStuff * stuff;
  const c = (bp2Num(b.con, 50) + dCon - 50) + G.bctCon * (ab('bct') - 50) + (swing === 'contact' ? G.conSwing : 0);
  const qc = bp2Clamp(q0 + Math.tanh(G.kM * c / 50) * Math.max(0, G.qT - q0), 0, 1);
  // 打球の速さ（km/h）：パワーで上限が決まり、芯への近さで上限に近づく。すそは上が指数・下が正規（G3）。打撃の方針はパワー換算
  const vTop = G.vBase + G.vPow * (bp2Num(b.pow, 50) + dPow - 50 + (swing === 'power' ? G.powSwingP : swing === 'contact' ? G.powSwingC : 0));
  const vk = bp2Clamp(vTop * (G.vLo + G.vHi * qc) + (n2 > 0 ? G.vUp * bp2UpT(n2) : G.vDn * n2), G.vMin, G.vMax);
  // 打ち出しの角度（度）：弾道の型と弾道の能力が中心、投手のゴロ傾向・投球の高さで動く。芯を外すほどばらつく
  const thC = G.thBase + G.thTraj * (bp2Num(b.trajX, 50) - 50) - G.thGo * bp2Num(T.go, 0) - G.thPitGb * (pab('gb') - 50) + G.thHeight * (0.5 - v) + dTh;
  const thSd = bp2Clamp(G.thSdMax - (G.thSdMax - G.thSdMin) * qc - G.thLd * (bp2Num(T.ld, 0.364) - 0.364), G.thSdLo, 40);
  const th = bp2Clamp(thC + thSd * n3, G.thMin, G.thMax);
  // 水平の方向（度、一塁側が正）：引っぱりの能力・内角ほど引っぱり。右打者の引っぱりは三塁側
  const inside = side === 'R' ? (0.5 - u) : (u - 0.5);
  const ph = bp2Clamp(pullDir * (G.phPull + G.phPullAb * (ab('pull') - 50) + G.phIn * inside * 2) + G.phSd * n4, -G.phMax, G.phMax);
  // 回転（rpm）：角度が高いほどバックスピン、低いゴロはトップスピン。横回転は引っぱり側へ曲がる向き
  const back = bp2Clamp(G.spBack0 + G.spBackTh * th + G.spBackSd * n5, G.spBackMin, G.spBackMax);
  const sideSpin = -G.spSide * ph;
  return { v: vk / 3.6, vKmh: vk, th, ph, back, side: sideSpin, qc, edge, tr, type: BP2_TYPE(th), lat: [n1, n2, n3, n4, n5] };
}
// 旧判定の結果の区分（くらべるためだけ）
function bp2LegacyClass(r) {
  const c = r && r.c; if (!c) return { c: '?', t: '?' };
  if (c === 'HR') return { c, t: 'HR' };
  if (c === 'GO') return { c, t: 'GB' };
  if (c === 'FO') return { c, t: 'FB' };
  if (c === 'LO') return { c, t: 'LD' };
  if (c === '1B' && r.inf) return { c: '1B内', t: 'GB' };
  if (c === '1B' || c === '2B' || c === '3B') return { c, t: 'H' };
  if (c === 'ROE') return { c, t: 'E' };
  return { c, t: '?' };
}
// 違いの理由の分類（仕様書60章：打球生成・到達・捕球・送球・走塁・規則・記録）。P2 で決められるのは「打球生成」と「規則（ファウル・本塁打の境界）」だけ
function bp2Diff(phys, leg) {
  const out = [];
  if (phys.fair === false) out.push({ k: '打球生成', why: '物理ではファウルの方向（旧判定ではファウルの判定は打球の前に済んでいる）' });
  if (leg.t === 'HR' && !phys.over) out.push({ k: '打球生成', why: '旧判定は本塁打、物理ではフェンスを越えない' });
  if (leg.t !== 'HR' && phys.over) out.push({ k: '打球生成', why: '旧判定は本塁打ではない、物理ではフェンスを越える' });
  if (leg.t === 'GB' && phys.type !== 'GB') out.push({ k: '打球生成', why: `旧判定はゴロ、物理の角度は${phys.type}` });
  if (leg.t === 'FB' && phys.type !== 'FB' && phys.type !== 'PU') out.push({ k: '打球生成', why: `旧判定はフライ、物理の角度は${phys.type}` });
  if (leg.t === 'LD' && phys.type !== 'LD') out.push({ k: '打球生成', why: `旧判定はライナー、物理の角度は${phys.type}` });
  if (phys.overBounce) out.push({ k: '規則', why: '跳ねてからフェンスを越えた（エンタイトルツーベースの候補。裁定は P3）' });
  if (leg.t === 'H' || leg.t === 'E' || leg.t === 'GB' || leg.t === 'FB' || leg.t === 'LD') out.push({ k: '到達・捕球', why: '安打・凡打・失策のちがいは野手が要る（P3 で評価。いまは未評価）', pending: true });
  return out;
}
// ---- 記録（メモリだけ） ----
const BP2_LOG_MAX = 20000;
const BP2_S = { log: [], agg: null, err: 0, errLast: '', ms: 0, n: 0, parks: new Map(), since: null, trace: true }; // trace（P6・BP-138）：打球ごとの記録（log）を残すか。メモリだけの設定でセーブに入らない。集計（agg）と結果には関係しない
function bp2SetTrace(on) { BP2_S.trace = on !== false; if (!BP2_S.trace) BP2_S.log = []; return { trace: BP2_S.trace, logKept: BP2_S.log.length }; }
function bp2AggNew() { return { n: 0, fin: 0, cap: 0, end: {}, legacy: {}, physType: {}, cross: {}, hrLegacy: 0, hrPhys: 0, hrBoth: 0, foulPhys: 0, overBounce: 0, diff: {}, vSum: 0, vSq: 0, thSum: 0, thSq: 0, phSum: 0, carrySum: 0, carryN: 0, vHist: {}, thHist: {}, phHist: {}, parkQ: {}, kind: {}, play: bp2PlayAggNew() }; }
// P3-1：1つのプレーの解決（BP3.resolve）の集計。試合の結果には使わない（記録だけ）
function bp2PlayAggNew() { return { n: 0, ok: 0, err: 0, errLast: '', codes: {}, cross: {}, cls: {}, why: {}, outs: 0, runs: 0, mono: 0, fin: 0, evN: 0, ms: 0, dp: 0, sf: 0, iff: 0, grd: 0, E: 0, A: 0, wild: 0, byKind: {} }; }
const bp2Cls = c => /^(1B|2B|3B|HR)/.test(c) ? 'H' : /^(GO|FO|LO|FC)$/.test(c) ? 'O' : c === 'ROE' ? 'E' : c === 'FOUL' ? 'F' : '?';
BP2_S.agg = bp2AggNew();
const bp2Inc = (o, k, d) => { o[k] = (o[k] || 0) + (d == null ? 1 : d); };
function bp2Reset() { BP2_S.log = []; BP2_S.agg = bp2AggNew(); BP2_S.err = 0; BP2_S.errLast = ''; BP2_S.ms = 0; BP2_S.n = 0; BP2_S.parks = new Map(); BP2_S.since = null; }
function bp2Park(N, tid, S) {
  let lz = 0; try { lz = tid === 'T' && typeof luckyOn === 'function' && N && luckyOn(N, S) ? 1 : 0; } catch (e) { }
  const y = bp2Num(S && S.y, 0), key = tid + ':' + y + ':' + lz; let g = BP2_S.parks.get(key);
  if (!g) { try { g = BP.parkOf(N, tid, S); } catch (e) { g = { geo: BP.PARK_STD, quality: 'assumed-standard', parkName: '', err: String(e && e.message || e) }; } BP2_S.parks.set(key, g); }
  return g;
}
// 1つのインプレーの打球を記録する（st・q・out は読むだけ。書きかえない）
// 時間の計測：ヘッドレス（決まった結果のモード）の performance.now はゲームの時計を進めるので使わない。ヘッドレスが渡す生の時計（__rawNow）だけを使い、ないときは計らない
function bp2Now() { try { if (typeof window !== 'undefined' && window.__HEADLESS) return typeof window.__rawNow === 'function' ? window.__rawNow() : 0; return typeof performance !== 'undefined' && performance.now ? performance.now() : 0; } catch (e) { return 0; } }
function bp2Record(st, d, q, policy, out) {
  const t0 = bp2Now();
  const g = st.g || {}, F = st.F || {}, Bt = st.Bt || {}, b = st.b || {}, p = st.p || {}, ctx = st.ctx || {}, N = ctx.N, S = ctx.S || (N && N.S);
  const home = st.bottom ? Bt : F, homeId = home && home.T && home.T.id || '';
  const key = [bp2Num(g.seed, 0), st.bottom ? 1 : 0, bp2Num(st.inn, 0), bp2Num(F.pc, 0), String(b.id || ''), String(p.id || '')];
  // 試合の種類（読むだけ）：R＝公式戦、FR＝フレッシュオールスター、FJ＝ファーム日本選手権、KS＝紅白戦 など。ゲームの試合の文脈（TM_CUR）か ctx.kind から。わからないときは「?」
  let kind = '?', gid = ''; try { const c = typeof TM_CUR !== 'undefined' ? TM_CUR : null; if (c && c.kind) { kind = String(c.kind); gid = String(c.gid || ''); } else if (ctx.kind) kind = String(ctx.kind); } catch (e) { }
  const rnd = BP.rng(key.concat(['contact']), 'shadow');
  let stuff = 0; try { stuff = bp2Num(st.pitcher && st.pitcher.stuff && st.pitcher.stuff[q.j], 0); } catch (e) { }
  const park = bp2Park(N, homeId, S);
  // P4：写像（読むだけ。乱数は使わない）。写像の量は記録（rec.map）に残す
  let map = null; if (typeof BPM !== 'undefined' && !BPM_S.off) { try { map = BPM.map(st, q, policy, park.geo); } catch (e) { map = { ok: false, why: ['写像の失敗：' + String(e && e.message || e).slice(0, 120)] }; BPM_S.skip.err = (BPM_S.skip.err || 0) + 1; } }
  const inp = { b, p, q, side: st.side, swing: policy && policy.swing, stuff, map };
  const gen = bp2Generate(inp, rnd);
  if (typeof bp4Hit === 'function') bp4Hit('gen'); // P7（D1）：試験の障害注入の場所「接触の生成の直後」（試験で印を立てたときだけ例外。ふだんは何もしない）
  const geo = map && map.ok ? BPM.geo(park.geo, map, gen.ph) : park.geo; // 飛びの写像（仮想の風）をつけた形。もとの形は変えない
  const fl = BP.fly(BP.launch(gen.v, BP.U.deg2rad(gen.th), BP.U.deg2rad(gen.ph), { back: gen.back, side: gen.side }), geo);
  const sm = fl.summary, fin = fl.events.every(e => Number.isFinite(e.t) && Number.isFinite(e.x) && Number.isFinite(e.y));
  const phys = { type: gen.type, fair: sm.fair, over: sm.end === 'over', overBounce: sm.end === 'over_bounce', end: sm.end, carry: sm.carry, firstLand: sm.firstLand, stop: sm.stop, wall: sm.wall ? { dist: sm.wall.dist, h: sm.wall.h } : null, overAt: sm.over ? { dist: sm.over.dist, z: sm.over.z, h: sm.over.h } : null, projLand: sm.projLand, apex: sm.apex, hang: sm.hang };
  const leg = bp2LegacyClass(out && out.r);
  let diff = bp2Diff(phys, leg);
  const A = BP2_S.agg;
  // P3-1：野手・送球・走者・裁定（BP3）。入力は読むだけ。乱数は物理専用（BP.rng）で、試合の乱数に触れない
  let play = null, playRes = null, playErr = typeof BP3 !== 'undefined' && BP3 && BP3.resolve ? '' : 'BP3 がない';
  if (!playErr && out && out.r) {
    const tp = bp2Now(), P = A.play;
    try {
      const I = BP3.inputFromState(st, gen, policy, geo); I.key = key.concat(['play']);
      // XBH（O57u）：外野手の守る深さ（BPX_K.depK が 0 のときは何もしない）。打つ前に決まる量（パワー＋写像の dPow）だけを使う
      if (typeof BPX_K !== 'undefined' && BPX_K.depK && map && map.ok) { const vt = BP2_GEN.vBase + BP2_GEN.vPow * (bp2Num(b.pow, 50) + bp2Num(map.dPow, 0) - 50); I.depth = Math.max(BPX_K.depLo, Math.min(BPX_K.depHi, BPX_K.depK * (vt - BP2_GEN.vBase))); }
      if (map && map.ok) { BPM.errInto(st, I, map); if (BPM.fldInto) BPM.fldInto(st, I, map); I.dReactB = map.dReactB; }
      if (N && N.bpMode === 'physics-v1' && typeof bp5Xp === 'function') { const xp = bp5Xp(N); if (xp) I.xp = xp; } // P5：追加プレー（doubleoff）を選んだときだけ。選ばなければ入力は P4 と同じ
      const res = BP3.resolve(I), pc = BP3.physCode(res), lc = BP3.legacyCode(out.r), why = BP3.diffWhy(res, lc); playRes = res;
      P.n++; if (res.ok) P.ok++; else { P.err++; P.errLast = String(res.err).slice(0, 200); }
      if (I.xp && typeof bp5CountXp === 'function') bp5CountXp(res);
      bp2Inc(P.codes, pc); bp2Inc(P.cross, lc + '>' + pc); bp2Inc(P.cls, bp2Cls(lc) + '>' + bp2Cls(pc)); for (const w of why) bp2Inc(P.why, w.k);
      P.outs += res.outsAdded; P.runs += res.runs.length; if (res.eventsMonotonic) P.mono++; if (res.finite) P.fin++; P.evN += res.events.length;
      if (res.flags.dp) P.dp++; if (res.flags.sf) P.sf++; if (res.flags.iff) P.iff++; if (res.flags.grd) P.grd++; if (res.flags.wild) P.wild++; P.E += res.credits.E.length; P.A += res.credits.A.length;
      { const K = P.byKind[kind] || (P.byKind[kind] = { n: 0, codes: {} }); K.n++; bp2Inc(K.codes, pc); }
      play = { code: pc, legacy: lc, prim: res.primary && res.primary.pos || null, mode: res.primary && res.primary.mode || null, outs: res.outsAdded, runs: res.runs.map(x => x.id || x.who), bases: res.bases, flags: Object.keys(res.flags).filter(k => res.flags[k]), E: res.credits.E, why: why.map(w => w.k + '：' + w.why), nEv: res.events.length, ok: res.ok, err: res.err,
        // P7（A2）：守備の物理の集計（getFieldingPhysics）のための値。解決の結果から写すだけ（結果・乱数は変えない）。
        // th＝送球（投げた守備位置と塁の番号：1＝一塁・2＝二塁・3＝三塁・4＝本塁。P7 E2 の試合の画面の「送球先」）、cr＝刺殺・補殺・失策・悪送球・併殺にかかわった守備位置、t＝主に処理した野手が球にふれた時刻（秒）、m＝捕球の余裕（秒）、pc＝空中の捕球の成功の見込み、rt＝反応の時間（秒）、sec＝球を確保した時刻（秒）
        fx: { th: (res.events || []).filter(e => e && e.type === 'throw' && !e.void).map(e => [String(e.actor || ''), e.base]), cr: { PO: res.credits.PO.slice(), A: res.credits.A.slice(), E: res.credits.E.slice(), TE: (res.credits.TE || []).slice(), DP: (res.credits.DP || []).slice() }, t: res.primary && Number.isFinite(res.primary.t) ? +res.primary.t.toFixed(3) : null, m: res.primary && Number.isFinite(res.primary.margin) ? +res.primary.margin.toFixed(3) : null, pc: res.primary && Number.isFinite(res.primary.pCatch) ? +res.primary.pCatch.toFixed(4) : null, rt: res.primary && Number.isFinite(res.primary.react) ? res.primary.react : null, sec: res.primary && Number.isFinite(res.primary.securedAt) ? +res.primary.securedAt.toFixed(3) : null } };
      diff = diff.filter(x => !x.pending); // 「到達・捕球（P3 で評価）」の未評価の印は、P3 の結果（play.why）に置きかえる
    } catch (e) { P.err++; P.errLast = String(e && e.message || e).slice(0, 200); playErr = P.errLast; playRes = null; }
    if (tp) P.ms += bp2Now() - tp;
  } if (typeof bp4Hit === 'function') bp4Hit('fielded'); /* P7（D1）：試験の障害注入の場所「捕球と送球のあと」（解決の集計を足したあと・記録の前） */ A.n++; if (fin) A.fin++; if (sm.end === 'cap') A.cap++;
  bp2Inc(A.end, sm.end); bp2Inc(A.legacy, leg.c); bp2Inc(A.physType, gen.type); bp2Inc(A.cross, leg.t + '>' + (phys.fair === false ? 'FOUL' : phys.over ? 'HR' : gen.type));
  if (leg.t === 'HR') A.hrLegacy++; if (phys.over) A.hrPhys++; if (leg.t === 'HR' && phys.over) A.hrBoth++; if (phys.fair === false) A.foulPhys++; if (phys.overBounce) A.overBounce++;
  for (const x of diff) bp2Inc(A.diff, x.k + (x.pending ? '（未評価）' : ''));
  { const K = A.kind[kind] || (A.kind[kind] = { n: 0, hrLegacy: 0, hrPhys: 0 }); K.n++; if (leg.t === 'HR') K.hrLegacy++; if (phys.over) K.hrPhys++; }
  A.vSum += gen.vKmh; A.vSq += gen.vKmh * gen.vKmh; A.thSum += gen.th; A.thSq += gen.th * gen.th; A.phSum += gen.ph; if (Number.isFinite(sm.carry)) { A.carrySum += sm.carry; A.carryN++; }
  bp2Inc(A.vHist, String(Math.floor(gen.vKmh / 10) * 10)); bp2Inc(A.thHist, String(Math.floor(gen.th / 10) * 10)); bp2Inc(A.phHist, String(Math.floor(gen.ph / 15) * 15)); bp2Inc(A.parkQ, park.quality || '?');
  const rec = { i: BP2_S.n, key, kind, gid, y: bp2Num(S && S.y, 0), day: bp2Num(S && S.done, 0), home: homeId, park: { name: park.parkName || '', q: park.quality || '', src: park.geo && park.geo.src, rev: park.geo && park.geo.rev }, inn: st.inn, half: st.bottom ? '裏' : '表', outs: st.outs, bat: String(b.id || ''), batN: b.n || '', pit: String(p.id || ''), pitN: p.n || '', side: st.side, pitch: { t: q.t, z: q.z, u: +bp2Num(q.u, 0).toFixed(3), v: +bp2Num(q.v, 0).toFixed(3), vel: q.vel }, swing: (policy && policy.swing) || '', gen: { vKmh: +gen.vKmh.toFixed(1), th: +gen.th.toFixed(1), ph: +gen.ph.toFixed(1), back: Math.round(gen.back), side: Math.round(gen.side), qc: +gen.qc.toFixed(3), tr: gen.tr, type: gen.type }, phys, legacy: leg, diff: diff.map(x => x.k + '：' + x.why), play, map: map ? { ok: !!map.ok, dCon: map.dCon, dPow: map.dPow, dTh: map.dTh, carry: map.carry, wind: map.wind, errMul: map.errMul, dReactB: map.dReactB, parts: map.parts, clip: map.clip, why: map.why, qArg: map.qArg } : null, ok: fin && sm.end !== 'cap' };
  BP2_S.n++; if (BP2_S.trace) { BP2_S.log.push(rec); if (BP2_S.log.length > BP2_LOG_MAX) BP2_S.log.splice(0, BP2_S.log.length - BP2_LOG_MAX); }
  if (t0) BP2_S.ms += bp2Now() - t0;
  return { res: playRes, gen, err: playErr, phys, map, geo, park, launch: { v: gen.v, th: gen.th, ph: gen.ph, back: gen.back, side: gen.side } }; // physics-v1 が結果に使う（shadow では使わない）
}
// ---- leadResponse を包む（shadow のときだけ） ----
let BP2_ORIG = null, BP2_CUR = 'legacy'; // BP2_CUR：いまのセーブのモード（N を持たない試合を数えるためだけに使う。結果には使わない）
function bp2Installed() { return !!BP2_ORIG; }
function bp2Install() {
  if (BP2_ORIG) return false;
  const orig = leadResponse; BP2_ORIG = orig;
  leadResponse = function (st, d, q, rates, policy) {
    { const N0 = st && st.ctx && st.ctx.N; // S2：未知のモードのセーブは、試合の最初の1球の前に止める（legacy の判定で黙って進めない）
      if (N0 && N0.bpMode != null && !BP2_MODES.includes(N0.bpMode)) { const msg = bp2UnknownMsg(N0.bpMode); throw typeof bp4Err === 'function' ? bp4Err(msg) : new Error('BP3_COMMIT：' + msg); } }
    const out = orig.apply(this, arguments);
    const N = st && st.ctx && st.ctx.N, md = N ? N.bpMode : null;
    if (md === 'physics-v1' && out && out.k === 'inplay') { // P3-2：物理で結果を決める。失敗は旧判定に置きかえず、エラーで止める
      if (typeof BP4_VER === 'undefined' || typeof bp4Commit !== 'function') throw new Error('BP3_COMMIT：physics-v1 の部品がない');
      if (N.bpModeVer !== BP4_VER.model) throw bp4Err(`このセーブの physics-v1 の版（${N.bpModeVer}）は今の版（${BP4_VER.model}）とちがう。黙って今の版で進めない。setPhysicsMode で physics-v1 を選びなおすと今の版になる`);
      if (typeof bp5Check === 'function') { const xe = bp5Check(N); if (xe) throw bp4Err(xe); } // P5：セーブの追加プレーがおかしいときは、黙って外さずに止める
      if (out.r && (out.r.solo || out.r.c === 'BUNT' || out.r.mid || out.r.mis)) return bp4Commit(st, out, null);
      bp4Hit('contact');
      let rec; try { rec = bp2Record(st, d, q, policy, out); } catch (e) { BP2_S.err++; BP2_S.errLast = String(e && e.message || e).slice(0, 200); throw bp4Err('物理の記録・解決の失敗：' + BP2_S.errLast); }
      bp4Hit('resolve');
      return bp4Commit(st, out, rec);
    }
    if (!N && BP2_CUR === 'physics-v1' && out && out.k === 'inplay' && typeof BP4_S !== 'undefined') { // P3-2 の対象外（N を持たない試合）。旧経路のまま。数えるだけ
      let kd = ''; try { const c = typeof TM_CUR !== 'undefined' ? TM_CUR : null; kd = c && c.kind ? String(c.kind) : st.ctx && st.ctx.kind ? String(st.ctx.kind) : st.ctx && st.ctx.me ? 'N なし（自分の選手あり）' : 'N なし'; } catch (e) { kd = '?'; }
      BP4_S.noN++; BP4_S.noNKind[kd] = (BP4_S.noNKind[kd] || 0) + 1;
    }
    try { if (out && out.k === 'inplay' && md === 'shadow') bp2Record(st, d, q, policy, out); }
    catch (e) { BP2_S.err++; BP2_S.errLast = String(e && e.message || e).slice(0, 200); }
    return out;
  };
  return true;
}
function bp2Uninstall() { if (!BP2_ORIG) return false; leadResponse = BP2_ORIG; BP2_ORIG = null; return true; }
// モードの読み書き（N はセーブのデータ）
// S2：未知のモードの理由の文（読みこみの警告・状態・止まったときのエラーで同じ文）
function bp2UnknownMsg(m) { return `知らない物理のモード「${String(m)}」（この版では legacy・shadow・physics-v1）。このままでは試合を進められない（試合の最初の1球の前で止まる）。物理エンジンの設定（setPhysicsMode）で legacy・shadow・physics-v1 のどれかを選びなおすと再開できる`; }
function bp2ModeOf(N) {
  const m = N && N.bpMode; if (m == null) return { mode: 'legacy', ok: true };
  if (!BP2_MODES.includes(m)) return { mode: String(m), ok: false, unknown: true, err: bp2UnknownMsg(m) };
  if (m === 'physics-v1' && (typeof BP4_VER === 'undefined' || N.bpModeVer !== BP4_VER.model)) return { mode: m, ok: false, err: `physics-v1 のモデルの版（${N.bpModeVer}）が今の版（${typeof BP4_VER !== 'undefined' ? BP4_VER.model : '?'}）とちがう。黙って今の版で進めないので、インプレーの打球でエラーで止まる。setPhysicsMode で physics-v1 を選びなおすと今の版になる` };
  if (typeof bp5Check === 'function') { const xe = bp5Check(N); if (xe) return { mode: m, ok: false, err: xe }; }
  return { mode: m, ok: true };
}
// physics-v1 は版がちがっても包む（包みの中で、版のちがいをエラーにするため）。S2：未知のモードも包む（包みの中で止めるため）
function bp2Sync(N) { const m = bp2ModeOf(N); BP2_CUR = m.mode; if (typeof bp5Sync === 'function') bp5Sync(N); if ((m.ok && m.mode === 'shadow') || m.mode === 'physics-v1' || m.unknown) bp2Install(); else bp2Uninstall(); return m; }
function bp2SetMode(N, mode, extras) {
  if (!N) return { ok: false, err: 'ゲームのデータがない' };
  if (!BP2_MODES.includes(mode)) return { ok: false, err: `知らないモード「${String(mode)}」。legacy・shadow・physics-v1 のどれか` };
  if (mode === 'physics-v1' && (typeof BP4_VER === 'undefined' || typeof BP3 === 'undefined')) return { ok: false, err: 'この版には physics-v1 の部品がない' };
  if (extras !== undefined && typeof bp5Set !== 'function') return { ok: false, err: 'この版には追加プレー（extras）がない' };
  if (extras !== undefined) { const chk = bp5Set({ bpExtras: N.bpExtras }, mode, extras); if (!chk.ok) return chk; } // P5：書きかえる前に確かめる（断るときは何も変えない）
  const m0 = bp2ModeOf(N), before = m0.mode, verBefore = N.bpModeVer;
  if (mode === 'legacy') { delete N.bpMode; delete N.bpModeVer; } else { N.bpMode = mode; N.bpModeVer = mode === 'physics-v1' ? BP4_VER.model : BP2_VER.model; }
  const xr = typeof bp5Set === 'function' ? bp5Set(N, mode, extras) : { ok: true, extras: [], changed: false };
  if (before !== mode || verBefore !== N.bpModeVer || xr.changed) { bp2Reset(); if (typeof bp4Reset === 'function') bp4Reset(); if (typeof bp5Reset === 'function') bp5Reset(); BP2_S.since = { y: bp2Num(N.S && N.S.y, 0), day: bp2Num(N.S && N.S.done, 0) }; }
  bp2Sync(N);
  return { ok: true, before, mode, extras: xr.extras, model: mode === 'physics-v1' ? BP4_VER.model : BP2_VER.model, note: mode === 'shadow' ? '試合の結果・乱数・成績は legacy と同じ。インプレーの打球ごとに物理の候補を記録する（記録はメモリだけで、セーブには入らない）' : mode === 'physics-v1' ? 'インプレーの打球の結果を物理（打球・野手・送球・走者・裁定）で決めて、打席の終わりに一度だけ反映する。試合の結果・乱数は legacy と変わる。係数は P6・P6.1 で legacy の総合成績に合わせて校正した（bp-1.1。追加プレーの係数は校正していない）。既知の差は getPhysicsCoverage の knownDiffs。対象外のプレー（盗塁など）は旧経路のまま。追加プレー（extras：bunt＝インプレーのバント・doubleoff＝飛球・ライナーの帰塁）は選んだものだけ物理で決める（選ばなければバントも旧経路）。legacy にもどすと、それより後の試合は旧判定にもどる（それまでの成績はそのまま）' : '物理の計算・記録をしない（もとのまま）' };
}
function bp2Summary() {
  const A = BP2_S.agg, n = Math.max(1, A.n), sd = (s, q) => Math.sqrt(Math.max(0, q / n - (s / n) * (s / n)));
  return { model: BP2_VER.model, physics: BP.VER.model, cfgHash: BP.CFG0.hash, installed: bp2Installed(), since: BP2_S.since, n: A.n, finite: A.fin, cap: A.cap, errors: BP2_S.err, errLast: BP2_S.errLast,
    msTotal: +BP2_S.ms.toFixed(1), msPerBall: A.n ? +(BP2_S.ms / A.n).toFixed(3) : null,
    gen: { vKmhMean: +(A.vSum / n).toFixed(1), vKmhSd: +sd(A.vSum, A.vSq).toFixed(1), thMean: +(A.thSum / n).toFixed(1), thSd: +sd(A.thSum, A.thSq).toFixed(1), phMean: +(A.phSum / n).toFixed(1), carryMean: A.carryN ? +(A.carrySum / A.carryN).toFixed(1) : null, vHist: A.vHist, thHist: A.thHist, phHist: A.phHist },
    physType: A.physType, physEnd: A.end, legacy: A.legacy, cross: A.cross,
    hr: { legacy: A.hrLegacy, physics: A.hrPhys, both: A.hrBoth, overBounce: A.overBounce, foulPhysics: A.foulPhys },
    diff: A.diff, parkQuality: A.parkQ, byKind: A.kind, kindNote: 'R＝公式戦（交流戦をふくむ）。FR＝フレッシュオールスター・FJ＝ファーム日本選手権・KS＝紅白戦・そのほか＝ポストシーズンなど（公式戦の成績には入らない試合）', logKept: BP2_S.log.length, logMax: BP2_LOG_MAX, trace: BP2_S.trace, play: bp2PlaySummary(), commit: typeof BP4 !== 'undefined' && BP4 ? BP4.summary() : null, extras: typeof BP5 !== 'undefined' && BP5 ? BP5.summary() : null };
}
function bp2PlaySummary() {
  const P = BP2_S.agg.play, n = P.n, r = (a, b) => b ? +(a / b).toFixed(4) : null, cnt = (o, f) => Object.keys(o).filter(f).reduce((s, k) => s + o[k], 0);
  const legH = cnt(P.cls, k => k.startsWith('H>')), physH = cnt(P.cls, k => k.endsWith('>H')), legE = cnt(P.cls, k => k.startsWith('E>')), physE = cnt(P.cls, k => k.endsWith('>E')), physF = cnt(P.cls, k => k.endsWith('>F')), same = cnt(P.cls, k => k[0] === k[2]);
  return { model: typeof BP3 !== 'undefined' && BP3 ? BP3.VER.model : null, n, ok: P.ok, errors: P.err, errLast: P.errLast, monotonic: P.mono, finite: P.fin, msTotal: +P.ms.toFixed(1), msPerBall: n ? +(P.ms / n).toFixed(3) : null, eventsPerBall: r(P.evN, n),
    codes: P.codes, cross: P.cross, cls: P.cls, why: P.why, byKind: P.byKind,
    rates: { legacyHit: r(legH, n), physHit: r(physH, n), legacyErr: r(legE, n), physErr: r(physE, n), physFoul: r(physF, n), sameClass: r(same, n), outsPerBall: r(P.outs, n), runsPerBall: r(P.runs, n), dp: P.dp, sf: P.sf, iff: P.iff, grd: P.grd, wildThrow: P.wild, errorsCredited: P.E, assists: P.A },
    note: 'shadow では P3-1 の解決は記録だけ（試合の結果・成績・守備記録は旧判定のまま）。physics-v1 では、この解決を結果に使う（summary.commit）。係数の一部は P6 で legacy の総合成績に合わせて校正した（getPhysicsCalibration。ほかは仮）。打球は P2 の生成をそのまま使う（旧判定でインプレーになった打球だけ）' };
}
// 書きこみの命令の巻きもどし（ヘッドレス）：命令の前の記録の位置と集計を覚え、エラーで状態を戻すときに、そのあとに書いた記録（確定しなかった記録）を消す（仕様書40章・BP-124）
function bp2Mark() {
  const b4 = typeof BP4_S !== 'undefined' ? BP4_S : null;
  const b5 = typeof BP5_S !== 'undefined' ? BP5_S : null, b5a = b5 && b5.agg;
  if (!BP2_S.n && !BP2_S.agg.n && !BP2_S.err && !(b4 && (b4.n || b4.skip || b4.err || b4.noN)) && !(b5a && (b5a.bunt.n || b5a.bunt.err || b5a.bunt.noN || b5a.xp.n))) return { empty: true };
  return { b5: b5 && typeof bp5Mark === 'function' ? bp5Mark() : null, n: BP2_S.n, agg: JSON.stringify(BP2_S.agg), err: BP2_S.err, errLast: BP2_S.errLast, ms: BP2_S.ms, b4: b4 ? JSON.stringify({ n: b4.n, foul: b4.foul, apply: b4.apply, skip: b4.skip, skipWhy: b4.skipWhy, codes: b4.codes, err: b4.err, errLast: b4.errLast, noN: b4.noN, noNKind: b4.noNKind }) : null };
}
function bp2Rollback(m) {
  if (!m) return false;
  const b4 = typeof BP4_S !== 'undefined' ? BP4_S : null;
  if (m.empty) { BP2_S.log = []; BP2_S.agg = bp2AggNew(); BP2_S.err = 0; BP2_S.errLast = ''; BP2_S.ms = 0; BP2_S.n = 0; if (b4 && typeof bp4Reset === 'function') bp4Reset(); if (typeof bp5Reset === 'function') bp5Reset(); return true; }
  if (typeof bp5Rollback === 'function') bp5Rollback(m.b5 || null);
  BP2_S.log = BP2_S.log.filter(r => r.i < m.n); BP2_S.n = m.n; BP2_S.agg = JSON.parse(m.agg); BP2_S.err = m.err; BP2_S.errLast = m.errLast; BP2_S.ms = m.ms;
  if (b4 && m.b4) Object.assign(b4, JSON.parse(m.b4));
  return true;
}
function bp2Log(o) { const a = o || {}, lim = bp2Clamp(Math.floor(bp2Num(a.limit, 50)), 1, 1000), off = Math.max(0, Math.floor(bp2Num(a.offset, 0))); let L = BP2_S.log; if (a.onlyDiff) L = L.filter(r => r.diff.some(x => !x.includes('（P3'))); if (a.batter) L = L.filter(r => r.bat === String(a.batter) || r.batN === String(a.batter)); if (a.kind) L = L.filter(r => r.kind === String(a.kind)); return { total: L.length, offset: off, items: L.slice(off, off + lim) }; }
const BP2_COVERAGE = Object.freeze([
  { k: 'path', t: '記録するのは、一球ごとの判定（既定の設定）のインプレーの打球だけ。従来の打席判定（設定で「従来」を選んだとき）は通らない。公式戦でない試合（フレッシュオールスター・紅白戦など）の打球も記録し、試合の種類（kind）をつける', st: '一部' },
  { k: 'foul', t: 'ファウルの打球・空振りは記録しない（打球の生成は、旧判定でインプレーになった打球だけ）', st: '未対応' },
  { k: 'bunt', t: 'バント・スクイズは別の処理なので記録しない（shadow）。physics-v1 で追加プレー bunt を選んだときは、インプレーのバントを物理で決める（getPhysicsCoverage の extras）', st: '未対応（shadow）' },
  { k: 'fielder', t: '野手（到達・捕球・送球）・走者・裁定を BP3 で計算して、旧判定とくらべて記録する（summary.play・log の play）。shadow では試合の結果に使わない。physics-v1（選んだ人だけ）では結果に使う（summary.commit・getPhysicsCoverage の commit）', st: '記録のみ（shadow）・結果に使う（physics-v1）' },
  { k: 'save', t: '記録はメモリだけ。セーブ・読みこみ・ブラウザの再読みこみで消える（セーブに入るのはモードだけ）', st: '仕様' },
  { k: 'map', t: 'P4：打球の生成に、能力・特殊能力・場面・配球の写像（BPM.map：接触の質・打球の速さ・打ち出しの角度）を足し、飛びの写像を仮想の風として軌道に入れる。shadow の記録（log の map）にも同じ写像が入る（shadow の試合の結果は legacy のまま）', st: '写像（P4）' },
  { k: 'browser', t: 'ブラウザの画面からモードを選ぶ所はない（ヘッドレスの命令だけ）。shadow のセーブをブラウザで読んでも記録はしない（結果は legacy と同じ）', st: '未対応（P7）' },
]);
const BP2 = Object.freeze({ VER: BP2_VER, MODES: BP2_MODES, GEN: BP2_GEN, COVERAGE: BP2_COVERAGE, generate: bp2Generate, legacyClass: bp2LegacyClass, diff: bp2Diff, modeOf: bp2ModeOf, setMode: bp2SetMode, sync: bp2Sync, installed: bp2Installed, summary: bp2Summary, log: bp2Log, reset: bp2Reset, mark: bp2Mark, rollback: bp2Rollback, setTrace: bp2SetTrace });
try { if (typeof window !== 'undefined' && !window.__HEADLESS) window.__bp2 = BP2; } catch (e) { }
