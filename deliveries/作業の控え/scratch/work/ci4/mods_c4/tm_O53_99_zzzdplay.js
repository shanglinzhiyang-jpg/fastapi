// ===== BASEBALL PHYSICS 1.0 — P3-1（通常打球のプレーの解決：純粋な計算） =====
// 仕様書 08〜13・62 章。P1 の物理（BP）の軌道を使い、野手の配置・到達・捕球・送球・ベースカバー・走者・時系列のできごと・裁定をして、
// 1つのプレーの結果（PlayResolution）を返す。
// ・P3-1 では試合の結果に使わない。shadow の記録で旧判定とくらべるだけ（試合に使うのは P3-2 の physics-v1。opt-in）。
// ・入力を書きかえない。ゲームの乱数（RND・baseballRandom・Math.random）を1回も引かない。物理専用の流れ perception・catch・throw・runner だけ。
//   DOM・Date・実時間も使わない。同じ入力なら必ず同じ結果。
// ・結果を先に決めない：打球の軌道と野手・走者の時刻のくらべから、捕球・アウト・進塁・得点が決まる。安打の種類も、打者が実際に着いた塁から決める。
// ・係数は仮の値（assumed）。P6 で一部を legacy のシーズン成績に合わせて校正した（tm_O53_99_zzzical.js の台帳）。実在の選手の測定値ではない。
// ・まだ扱わないことは BP3_COVERAGE に書く（扱ったふりをしない）。
const BP3_VER = Object.freeze({ model: 'bp-1.1', schema: 1 }); // bp-1.1（P6.1）：タッチアップの本塁の判断の余裕 tagHomeStd を、安打の本塁の判断（homeGoStd）から分けた（乱数の引き方は p6 と同じ）。p6（P6）：係数を校正し、後退の補正（backTIF・backTOF・backV）とフェンス際の処理（wallPick）を足した。乱数の引き方は p3b と同じ。以前の p3b（P3-2）：照合用の項目（inRunners・batterId・basesWho・credits.TE）を足した。解決の手順・係数・乱数の引き方は p3a と同じ
const BP3_POS = Object.freeze(['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF']);
const BP3_OF = Object.freeze({ LF: 1, CF: 1, RF: 1 });
const bp3C = (x, a, b) => x < a ? a : x > b ? b : x;
const bp3N = (x, d) => { const v = Number(x); return Number.isFinite(v) ? v : d; };
const bp3Sig = x => 1 / (1 + Math.exp(-x));
const bp3Ms = t => Math.round(t * 1000); // 時刻は 1 ms の整数で比べる（仕様書13章）
// ---- 仮の係数（仕様書09〜12章の初期案の範囲から。実測ではない） ----
const BP3_K = Object.freeze({
  // 野手の反応・速さ（09章：反応 0.15〜0.65 秒、最高速度 4〜9 m/s、加速度 2〜6 m/s²）
  reactIF: 0.27, reactOF: 0.6, reactP: 0.55, reactC: 0.45, kReactJmp: 0.004, kReactJud: 0.002, reactLo: 0.15, reactHi: 0.65, aptReact: 0.25,
  percSd: 0.10, kPercJud: 0.0012, percLo: 0.03, percHi: 0.20, // 打球の読みのずれ（反応に足す）
  v0: 6.9, kVSpd: 0.035, kVRng: 0.012, vLo: 4.0, vHi: 9.0,
  a0: 4.0, kAJmp: 0.025, aLo: 2.0, aHi: 6.0,
  hCatch0: 2.45, kHJmp: 0.006, hField: 1.7, // 空中で捕れる高さ・跳ねた球を捕れる高さ（m）
  allowAir: 1.1, allowGround: 1.8, diveExtra: 0.9, gndComfort: 0.15, gndWait: 0.35,
  // P6：後退の補正（09章「後退・横移動・方向転換には別の補正」・36章）。野手は本塁（捕手は投手）のほうを向いて構える。動く向きが後ろ向きの割合 b（0〜1）に応じて、向きを変える時間 b×backT と、走る時間の伸び 1/(1−b×backV) を足す。0 なら P5 までと同じ
  backTIF: 0.1, backTOF: 0.2, backV: 0.05,
  wallPick: 0.9, // P6：フェンス際の処理（36章の捕球姿勢「壁際」）。フェンスに当たったあとの球を外野手が拾うときに足す時間（秒）。0 なら P5 までと同じ
  // 捕球（10章）：logit = 基本 + 技術 + 余裕 − 速さ − 姿勢 − 壁
  cFly: 3.4, cPopup: 4.0, cLiner: 2.4, cGround: 1.85, kSkill: 1.2, kMargin: 1.6, mLo: -0.3, mHi: 0.8,
  kSpLiner: 0.06, spLiner0: 25, kSpGround: 0.05, spGround0: 15, pDive: 1.6, pWall: 0.9, wallNear: 3.0, pRun: 0.5,
  errStdMargin: 0.30, errStdP: 0.88, // 失策の基準（標準的な同じ守備位置の野手なら普通に捕れた）
  dropOF: 1.0, dropOFr: 0.8, bobIF: 0.5, bobIFr: 0.7, maxTry: 3,
  // 送球（11章）
  vT0: 33, kVArm: 0.16, vTLo: 24, vTHi: 42,
  trIF: 0.42, trOF: 1.15, trP: 0.70, trC: 0.75, kTrHnd: 0.004, trDive: 0.35,
  trLo: 0.25, // P6：捕ってから投げるまでの下限（秒）。P5 までは式の中の 0.35（捕球の技術 hnd が高い内野手で差が消えないように下げた）
  accSd0: 0.55, kAccThr: 0.012, kAccD: 0.012, accAdj: 0.9, accWild: 1.75, kAdj: 0.22,
  recvForce: 0.06, recvTag: 0.22, recvTagC: 0.30, kTagC: 0.003, coverReact: 0.25, coverV: 0.92,
  pivot: 0.35, kPivotHnd: 0.003, pivotLo: 0.20, pivotHi: 0.9,
  relayD: 70, relayTr: 0.45, sigDec: 0.18,
  // 走者（12章）
  bReactR: 0.30, bReactL: 0.18, rv0: 8.2, kRvSpd: 0.045, rvLo: 6.8, rvHi: 9.8, ra0: 5.5, kRaSpd: 0.02, raLo: 4.0, raHi: 7.0,
  turn0: 0.32, kTurnRun: 0.002, turnLo: 0.2, turnHi: 0.45,
  lead1: 3.6, lead2: 4.5, lead3: 3.0, sec: 1.2, hrLead: 7.0, rReact: 0.22, kRReactJud: 0.0015, tagReact: 0.12, halfway: 6.0, halfCarry: 65,
  goStd: 0.15, go2out: 0.15, homeGoStd: 0.35, tagHomeStd: 0.75, // tagHomeStd（P6.1・0.75 は校正の値。台帳 BP61_CAL）：三塁走者がタッチアップで本塁を狙う見込みの余裕（秒）。P6 までは安打の本塁の判断と同じ homeGoStd を使っていた
  // 守備側の判断
  dLead: 0.55, dHome: 0.35, dHold: 0.08, vHome: 2.2, v3B: 1.25, v2B: 1.15, vDP: 0.7,
  dThrowV: 0.06, // 外野からの送球：見込みのアウト×重みがこれ以上なら投げる（以前の 0.25 は走者の判断としきい値がほとんど重ならず、安打のあとの送球がまず起きなかった）
  iffMargin: 0.6, iffApex: 10,
  gbPass: 35, ldPass: 45, ldLead: 3.0, // 押し出されない走者はゴロが内野（35m）を抜けるのを、ライナーでは内野（45m）を越えるのを見てから走る（仮）
});
// ---- XBH（長打の発生の構造）の開発版 O57u の作りの候補。どれも 0 のとき O57t（bp-1.1）とまったく同じ（乱数も余分に引かない） ----
// rjOn：走者の判断の見込みのずれ（XBH-009）。外野の打球で、走者が次の塁を狙うかを決める見込みの余裕に、走者ごとに1つのずれ ε×σ を足す。
//   ε は物理専用の新しい乱数の流れ rjudge から、打者・一塁・二塁・三塁走者の順に必ず4つ引く（いない走者の分も引く。どの経路でも並びが同じ）。
//   ずれは走者が見て判断したときの読みちがい。送球の結果（throw の流れ）は見ない。σ＝rjSd×(1−rjAb×((走塁＋野球脳)/2−50)/50)（下限 0.05 秒）。
//   走塁・野球脳は旧方式の走者の進塁の速さ rspd の「判断」の部分（(走力＋走塁)/2＋(野球脳−50)×0.25）に使われている能力。
// go3Add：三塁を狙うときだけ、しきい値に足す余裕（秒）。
// depK：外野手の守る深さ（m）＝depK×(打者の打球の速さの上限の見込み vTop − vBase)、depLo〜depHi で切る（XBH-004・006・017）。
//   vTop＝vBase＋vPow×(パワー＋写像の dPow−50)：打つ前に決まる量（打者・投手・使用球・球場の写像）。打撃の方針と打球の結果は使わない。
//   守備は打者の強さを見て深さを変える（強い打者には下がり、弱い打者には前に出る）。0 なら前と同じ（深さは標準の位置）。
const BPX_K = Object.freeze({ rjOn: 0, rjSd: 0.25, rjAb: 0, go3Add: 0, depK: 0, depLo: -15, depHi: 12 });
// ---- 守備位置（08章）。[本塁からの距離 m, 方向 度（センター 0・一塁側が正）] の既定（仮） ----
const BP3_STD = Object.freeze({ '1B': [33, 38], '2B': [45, 14], SS: [46, -14], '3B': [33, -37], LF: [87, -27], CF: [98, 0], RF: [87, 27] });
const BP3_PRIO_AIR = Object.freeze({ CF: 0, LF: 1, RF: 1, SS: 2, '2B': 3, '3B': 4, '1B': 5, C: 6, P: 7 });
const BP3_PRIO_GND = Object.freeze({ SS: 0, '3B': 1, '2B': 2, '1B': 3, P: 4, C: 5, CF: 6, LF: 7, RF: 7 });
const BP3_BASEXY = Object.freeze([[0, 0], [BP.D / Math.SQRT2, BP.D / Math.SQRT2], [0, BP.D * Math.SQRT2], [-BP.D / Math.SQRT2, BP.D / Math.SQRT2], [0, 0]]); // 0＝本塁・1〜3塁・4＝本塁
function bp3Pol(d, deg) { const r = deg * Math.PI / 180; return [d * Math.sin(r), d * Math.cos(r)]; }
// 野手の初めの位置。o：{ side, pull, shift, runners, outs, override }
function bp3Align(o) {
  const a = o || {}, ps = a.side === 'L' ? 1 : -1, sh = String(a.shift || ''), r = a.runners || [], outs = bp3N(a.outs, 0);
  const rot = ps * bp3C(0.08 * (bp3N(a.pull, 50) - 50), -4, 4) + (sh === 'pull' ? ps * 9 : 0);
  const P = { P: [0, 17.4], C: [0, -1.0] };
  for (const k of ['1B', '2B', 'SS', '3B', 'LF', 'CF', 'RF']) {
    let [d, ang] = BP3_STD[k]; const of = !!BP3_OF[k];
    ang += of ? rot * 1.1 : rot;
    if (!of && sh === 'in') d = k === '1B' || k === '3B' ? 27 : 31;
    if (of && a.depth) d += bp3N(a.depth, 0); // XBH（O57u）：打者の強さの見込みによる外野の深さ（BPX_K.depK が 0 のときは入力に depth が無いので前と同じ）
    if (of && sh === 'of_deep') d += 8; if (of && sh === 'of_in') d -= 10;
    if ((k === '2B' || k === 'SS') && r[0] && outs < 2 && sh !== 'in') { d -= 4; ang += k === '2B' ? -3 : 3; } // 併殺の位置
    if (k === '1B' && r[0] && !r[1] && sh !== 'in') { d = 28.5; ang = 43; } // 一塁走者を押さえる
    P[k] = bp3Pol(d, ang);
  }
  if (a.override) for (const k of Object.keys(a.override)) if (P[k] && Array.isArray(a.override[k])) P[k] = [bp3N(a.override[k][0], P[k][0]), bp3N(a.override[k][1], P[k][1])];
  return P;
}
// ---- 野手の動き（09章） ----
const bp3Ab = (f, k) => bp3N(f && f.ab && f.ab[k], 50);
function bp3Kin(f, pos, std) {
  const K = BP3_K, g = k => std ? 50 : bp3Ab(f, k), apt = std ? 1 : bp3C(bp3N(f && f.apt, 1), 0.5, 1.1), of = !!BP3_OF[pos];
  const r0 = pos === 'P' ? K.reactP : pos === 'C' ? K.reactC : of ? K.reactOF : K.reactIF;
  const tReact = bp3C(r0 - K.kReactJmp * (g('jmp') - 50) - K.kReactJud * (g('jud') - 50) + (1 - Math.min(1, apt)) * K.aptReact, K.reactLo, K.reactHi);
  const vMax = bp3C(K.v0 + K.kVSpd * (g('spd') - 50) + K.kVRng * (g('rng') - (1 - Math.min(1, apt)) * 40 - 50), K.vLo, K.vHi);
  const acc = bp3C(K.a0 + K.kAJmp * (g('jmp') - 50), K.aLo, K.aHi);
  const hCatch = bp3C(K.hCatch0 + K.kHJmp * (g('jmp') - 50), 2.1, 2.9);
  const aptPen = (1 - Math.min(1, apt)) * 30;
  const skA = (pos === 'P' ? g('pfd') : pos === 'C' ? g('bfd') : 0.6 * g('fld') + 0.4 * g('hnd')) - aptPen;
  const skG = (pos === 'P' ? g('pfd') : pos === 'C' ? g('bfd') : 0.5 * g('fld') + 0.5 * g('hnd')) - aptPen;
  const tr0 = pos === 'P' ? K.trP : pos === 'C' ? K.trC : of ? K.trOF : K.trIF;
  const transfer = bp3C(tr0 - K.kTrHnd * (g('hnd') - 50), K.trLo, 1.6);
  const vThrow = bp3C(K.vT0 + K.kVArm * (g('arm') - 50), K.vTLo, K.vTHi);
  const thr = pos === 'C' ? (std ? 50 : bp3N(f && f.ab && f.ab.cthr, g('thr'))) : g('thr');
  const percSd = std ? 0 : bp3C(K.percSd - K.kPercJud * (g('jud') - 50), K.percLo, K.percHi);
  const backT = of ? K.backTOF : K.backTIF; // P6：後退の補正（向きを変える時間）
  return { pos, id: f && f.id || '', tReact, vMax, acc, hCatch, skA, skG, transfer, vThrow, thr, hnd: g('hnd'), tag: g('tag'), percSd, apt, backT };
}
function bp3Reach(k, t) { const m = t - k.tReact; if (m <= 0) return 0; const ta = k.vMax / k.acc; return m <= ta ? 0.5 * k.acc * m * m : 0.5 * k.acc * ta * ta + k.vMax * (m - ta); }
function bp3Cover(k, d) { if (d <= 0) return 0; const ta = k.vMax / k.acc, da = 0.5 * k.acc * ta * ta; return d <= da ? Math.sqrt(2 * d / k.acc) : ta + (d - da) / k.vMax; }
// ---- 打球の軌道（P1 の bpFly の刻み） ----
function bp3Path(L, geo, cfg) {
  const tr = [], fl = BP.fly(L, geo, { cfg, trace: tr }), n = tr.length / 4, T = { t: [], x: [], y: [], z: [], sp: [], n, land: n, fl };
  for (let i = 0; i < n; i++) { T.t.push(tr[4 * i]); T.x.push(tr[4 * i + 1]); T.y.push(tr[4 * i + 2]); T.z.push(tr[4 * i + 3]); }
  for (let i = 0; i < n; i++) { const j = i + 1 < n ? i + 1 : i, k = j === i ? i - 1 : i, dt = T.t[j] - T.t[k]; T.sp.push(k >= 0 && dt > 0 ? Math.hypot(T.x[j] - T.x[k], T.y[j] - T.y[k], T.z[j] - T.z[k]) / dt : 0); }
  for (let i = 1; i < n; i++) if (T.z[i] <= 1e-6) { T.land = i; break; }
  if (n && T.z[0] <= 1e-6) T.land = 0;
  const end = fl.summary.end; T.rest = end === 'stop' && n ? [T.x[n - 1], T.y[n - 1]] : null; T.tEnd = n ? T.t[n - 1] : 0;
  return T;
}
// 1人の野手が球に届く所を探す（09章）。air：空中で捕れる所（余裕が最大の所）。gnd：跳ねた・転がる球を捕れる最初の所
function bp3Intercept(T, S, k, perc, opt) {
  const K = BP3_K, o = opt || {}, tR = k.tReact + (perc || 0);
  // P6：後退の補正。向き（構えたときに顔を向けている方向）：捕手は投手のほう（＋y）、ほかは本塁のほう。係数が 0 のときは P5 までと同じ式
  const bOn = (k.backT > 0 || K.backV > 0), s0 = Math.hypot(S[0], S[1]) || 1, fx = k.pos === 'C' ? 0 : -S[0] / s0, fy = k.pos === 'C' ? 1 : -S[1] / s0;
  const back = (x, y, d) => bOn && d > 1e-9 ? Math.max(0, -((x - S[0]) * fx + (y - S[1]) * fy) / d) : 0;
  const need = (d, allow, b) => d <= allow ? tR * 0.6 * (d / allow) : (b > 0 ? tR + b * k.backT + bp3Cover(k, d - allow) / Math.max(0.5, 1 - b * K.backV) : tR + bp3Cover(k, d - allow));
  let air = null, airD = null, gnd = null, g1 = null, gD = null;
  for (let i = 1; i < T.n; i++) {
    const t = T.t[i], z = T.z[i], d = Math.hypot(T.x[i] - S[0], T.y[i] - S[1]), b = back(T.x[i], T.y[i], d);
    if (i < T.land) {
      if (o.air === false || z > k.hCatch) continue;
      const m = t - need(d, K.allowAir, b);
      if (m >= 0) { if (!air || m > air.margin) air = { i, t, x: T.x[i], y: T.y[i], z, d, sp: T.sp[i], margin: m, dive: false }; }
      else { const m2 = t - need(d, K.allowAir + K.diveExtra, b); if (m2 >= 0 && (!airD || m2 > airD.margin)) airD = { i, t, x: T.x[i], y: T.y[i], z, d, sp: T.sp[i], margin: m2, dive: true }; }
    } else {
      if (o.ground === false || z > K.hField) continue;
      const m = t - need(d, K.allowGround, b), rec = { i, t, x: T.x[i], y: T.y[i], z, d, sp: T.sp[i], margin: m, dive: false };
      if (m >= K.gndComfort) { gnd = (g1 && t - g1.t > K.gndWait) ? g1 : rec; break; }
      if (m >= 0 && !g1) g1 = rec;
      if (!gD && !g1) { const m2 = t - need(d, K.allowGround + K.diveExtra, b); if (m2 >= 0) gD = Object.assign({}, rec, { margin: m2, dive: true }); }
    }
  }
  if (!gnd && T.rest && o.ground !== false) { // 止まった球：歩いて取りに行ける
    const d = Math.hypot(T.rest[0] - S[0], T.rest[1] - S[1]), tn = need(d, K.allowGround, back(T.rest[0], T.rest[1], d)), t = Math.max(T.tEnd, tn);
    const rest = { i: T.n - 1, t, x: T.rest[0], y: T.rest[1], z: 0, d, sp: 0, margin: t - tn, dive: false, rest: true };
    gnd = g1 && g1.t <= t ? g1 : rest;
  }
  if (!gnd) gnd = g1 || gD;
  return { air: air || airD, gnd };
}
// 捕球の確率（10章）。kind：fly／popup／liner／ground
function bp3PCatch(k, kind, c, geo) {
  const K = BP3_K, base = kind === 'popup' ? K.cPopup : kind === 'liner' ? K.cLiner : kind === 'ground' ? K.cGround : K.cFly;
  const sk = (kind === 'ground' ? k.skG : k.skA) - 50;
  let lg = base + K.kSkill * sk / 50 + K.kMargin * bp3C(c.margin, K.mLo, K.mHi);
  if (kind === 'liner') lg -= K.kSpLiner * Math.max(0, c.sp - K.spLiner0);
  if (kind === 'ground') lg -= K.kSpGround * Math.max(0, c.sp - K.spGround0);
  if (c.dive) lg -= K.pDive;
  if (c.margin < 0.1 && c.d > 12) lg -= K.pRun;
  let wall = false; if (geo && kind !== 'ground') { const dist = Math.hypot(c.x, c.y), dims = geo.dims; if (dims) { const ang = Math.atan2(c.x, c.y) * 180 / Math.PI, near = bp3WallDist(geo, ang); if (near != null && near - dist < K.wallNear) { lg -= K.pWall; wall = true; } } }
  return { p: bp3Sig(lg), logit: lg, wall };
}
function bp3WallDist(geo, angDeg) { const d = geo.dims; if (!d) return null; const A = [-45, -22.5, 0, 22.5, 45], D = [d.lf, d.lc, d.cf, d.rc, d.rf]; if (angDeg <= -45) return D[0]; if (angDeg >= 45) return D[4]; for (let i = 0; i < 4; i++) if (angDeg <= A[i + 1]) { const f = (angDeg - A[i]) / 22.5; return D[i] + (D[i + 1] - D[i]) * f; } return D[4]; }
// ---- 送球（11章） ----
// 送球の平均の速さ／初速（仮）：短い送球は強く投げない。45m より長いと山なり・ワンバウンドで落ちていく（P3-1 の単体試験で、中継が一度も選ばれない係数だったので直した）
function bp3ThrowEff(d) { return d < 20 ? 0.74 : d < 45 ? 0.74 + (d - 20) * 0.0072 : Math.max(0.62, 0.92 - (d - 45) * 0.004); }
function bp3Flight(k, d) { return d / (k.vThrow * bp3ThrowEff(d)); }
function bp3AccSd(k, d) { const K = BP3_K; return bp3C(K.accSd0 + K.kAccThr * (50 - k.thr) + K.kAccD * d, 0.25, 3.5); }
// ---- 走者（12章）。塁の道のりの座標 u：本塁 0・一塁 D・二塁 2D・三塁 3D・本塁 4D ----
function bp3RunKin(r, isBatter, side) {
  const K = BP3_K, a = r && r.ab || {}, g = k => bp3N(a[k], 50);
  return { id: r && r.id || '', vMax: bp3C(K.rv0 + K.kRvSpd * (g('spd') - 50), K.rvLo, K.rvHi), acc: bp3C(K.ra0 + K.kRaSpd * (g('spd') - 50), K.raLo, K.raHi), turn: bp3C(K.turn0 - K.kTurnRun * (g('run') - 50), K.turnLo, K.turnHi),
    react: isBatter ? (side === 'L' ? K.bReactL : K.bReactR) : bp3C(K.rReact - K.kRReactJud * (g('jud') - 50), 0.1, 0.4), jud: g('jud') };
}
function bp3RunT(rk, d) { if (d <= 0) return 0; const ta = rk.vMax / rk.acc, da = 0.5 * rk.acc * ta * ta; return d <= da ? Math.sqrt(2 * d / rk.acc) : ta + (d - da) / rk.vMax; }
// 走者 R が塁 b（1〜4）に着く時刻。R：{ rk, u0, t0 }。途中で回った塁の数だけ回る時間を足す
function bp3Arrive(R, b) { const D = BP.D, u = b * D, passed = Math.max(0, Math.ceil((u - 1e-6) / D) - 1 - Math.floor((R.u0 + 1e-6) / D)); return R.t0 + bp3RunT(R.rk, u - R.u0) + Math.max(0, passed) * R.rk.turn; }
// ---- 物理専用の乱数（流れごと）。fix で試験の値を差しこめる（仕様書62章の fixture） ----
function bp3Draws(key, fix) {
  const f = fix || {}, mk = s => BP.rng(key.concat([s]), s);
  const rc = mk('catch'), rt = mk('throw'), rr = mk('runner'), rp = mk('perception');
  const qc = Array.isArray(f.catchU) ? f.catchU.slice() : null, qt = Array.isArray(f.throwOff) ? f.throwOff.slice() : null, qr = Array.isArray(f.runnerU) ? f.runnerU.slice() : null;
  const norm = r => { let u = r(); if (u < 1e-12) u = 1e-12; const v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const used = { catch: 0, throw: 0, runner: 0, perception: 0 };
  let rj = null; // XBH（O57u）：走者の判断のずれの流れ。BPX_K.rjOn のときだけ作る（切のときは引かない。used にも足さない）
  const qj = Array.isArray(f.rjudge) ? f.rjudge.slice() : null;
  return {
    rjudge: () => { used.rjudge = (used.rjudge || 0) + 1; if (qj && qj.length) return qj.shift(); if (!rj) rj = BP.rng(key.concat(['rjudge']), 'runner'); return norm(rj); }, // 流れの名前は runner（BP_STREAMS は変えない）・材料に 'rjudge' を足して、走者の流れ（材料 'runner'）とは別の並び
    perc: () => { used.perception++; return f.noPerception ? 0 : Math.abs(norm(rp)); },
    catchU: () => { used.catch++; return qc && qc.length ? qc.shift() : rc(); },
    throwOff: sd => { used.throw++; return qt && qt.length ? qt.shift() : norm(rt) * sd; },
    runnerU: () => { used.runner++; return qr && qr.length ? qr.shift() : rr(); },
    used,
  };
}
// ---- 時系列のできごとの列（13章）：1 ms の整数時刻・同じ時刻は優先の小さい順・それでも同じなら入れた順 ----
const BP3_PR = Object.freeze({ contact: 0, catch: 1, secure: 1, drop: 1, foul: 1, hr: 1, grd: 1, iff: 1, throw: 2, receive: 2, out: 3, arrive: 4, run: 4, dead: 9 });
function bp3Queue() {
  const a = []; let seq = 0;
  return {
    push(e) { const ev = Object.assign({ tms: bp3Ms(e.t), pr: BP3_PR[e.type] != null ? BP3_PR[e.type] : 5, seq: seq++ }, e); a.push(ev); return ev; },
    sorted() { return a.slice().sort((x, y) => x.tms - y.tms || x.pr - y.pr || x.seq - y.seq); },
    size() { return a.length; },
  };
}
function bp3NewOut(key, outs0, notes) { return { ver: BP3_VER.model, ok: true, err: '', key, outs0, code: '', flags: {}, outs: [], runs: [], bases: [null, null, null], basesWho: [null, null, null], inRunners: [null, null, null], batterId: '', outsAdded: 0, credits: { PO: [], A: [], E: [], DP: [], TE: [] }, events: [], log: {}, primary: null, roles: {}, notes: notes || [] }; }
// ---- 1つのプレーを解決する（入力は書きかえない） ----
// inp：{ launch:{v(m/s),th,ph(度),back,side(rpm)}, geo, fielders:{P:{id,ab,apt},…}, batter:{id,ab}, side:'R'|'L', runners:[r1,r2,r3]（{id,ab}|null）, outs,
//        shift, hitRun, pull, key（乱数の材料の配列）, fix（試験用：catchU・throwOff・runnerU・noPerception・react{位置:秒}）, align（位置の上書き）, cfg }
function bp3Resolve(inp) {
  const K = BP3_K, I = inp || {}, key = Array.isArray(I.key) ? I.key.map(String) : ['p3'], fix = I.fix || {}, R = bp3Draws(key, fix);
  // P4：失策の倍率（tm_O53_99_zzzgmap.js：チームの捕球・送球×・エラー癖・球団の設備・球場の失策の補正・お笑い球団）。ないときは 1（P3 と同じ）。
  // 普通に捕れる球（標準の野手なら捕れた球）の捕れない確率と、送球のずれの広がりにだけかける（難しい球の捕球は野手の能力のまま）
  const EM = Number.isFinite(Number(I.errMul)) && I.errMul != null ? bp3C(Number(I.errMul), 0, 30) : 1; R.errMul = EM;
  const pRoutine = (p, ok) => EM !== 1 && ok ? 1 - Math.min(1, (1 - p) * EM) : p;
  const outs0 = bp3C(Math.floor(bp3N(I.outs, 0)), 0, 2), side = I.side === 'L' ? 'L' : 'R', runnersIn = [0, 1, 2].map(i => (I.runners || [])[i] || null);
  const geo = I.geo || BP.PARK_STD, Q = bp3Queue(), notes = [];
  const out = bp3NewOut(key, outs0, notes);
  out.inRunners = runnersIn.map(r => r ? String(r.id || '') : null); out.batterId = String((I.batter && I.batter.id) || ''); // P3-2：反映するときの照合用（打つ前の走者・打者）
  let T;
  try { const L = I.launch || {}; T = bp3Path(BP.launch(bp3N(L.v, 0), BP.U.deg2rad(bp3N(L.th, 0)), BP.U.deg2rad(bp3N(L.ph, 0)), { back: bp3N(L.back, 0), side: bp3N(L.side, 0) }), geo, I.cfg); }
  catch (e) { out.ok = false; out.err = '打球の計算の失敗：' + String(e && e.message || e); return out; }
  const sm = T.fl.summary; out.batted = { end: sm.end, fair: sm.fair, carry: sm.carry, hang: sm.hang, apex: sm.apex, firstLand: sm.firstLand, wall: sm.wall, over: sm.over, stop: sm.stop };
  if (sm.end === 'cap') { out.ok = false; out.err = '打球の計算が上限で止まった'; return out; }
  Q.push({ t: 0, type: 'contact', actor: 'B', cause: '打球' });
  // P5（追加プレー・個別に解放）：xp.doubleoff（飛球・ライナーの帰塁）・bunt（バント）。どちらもないときは P4 とまったく同じ（乱数を余分に引かない）
  const XP = I.xp || null, BU = I.bunt && typeof I.bunt === 'object' ? I.bunt : null, RET = !!((XP && XP.doubleoff) || BU);
  // 野手
  const pos0 = bp3Align(I.depth ? { side, pull: I.pull, shift: I.shift, runners: runnersIn, outs: outs0, override: I.align, depth: I.depth } : { side, pull: I.pull, shift: I.shift, runners: runnersIn, outs: outs0, override: I.align });
  if (BU) bp5BuntAlign(pos0, BU, runnersIn, outs0);
  const KIN = {}, PERC = {}, CAND = {};
  for (const p of BP3_POS) {
    const f = (I.fielders || {})[p] || { id: '', ab: {} }; KIN[p] = bp3Kin(f, p, false);
    if (BU) bp5BuntKin(KIN[p], p, BU);
    if (fix.react && Number.isFinite(fix.react[p])) KIN[p].tReact = fix.react[p];
    PERC[p] = R.perc() * KIN[p].percSd; // 9人ぶん、いつも同じ順で引く（どの経路でも乱数の並びが同じ）
  }
  // P7（A2・記録のためだけ）：主に処理した野手の反応の時間（反応＋打球の読みのずれ。この解決で到達の計算に実際に使った値）を、閉じるとき（bp3Close）に out.primary.react に写す。
  // 数えない欄（JSON に出ない・乱数を引かない）なので、解決の結果は変わらない
  Object.defineProperty(out, '_rt', { value: p => (KIN[p] ? +(KIN[p].tReact + (PERC[p] || 0)).toFixed(3) : null), enumerable: false });
  const th = bp3N((I.launch || {}).th, 0), typ = th < 10 ? 'GB' : th < 25 ? 'LD' : th < 50 ? 'FB' : 'PU';
  const fair = sm.fair !== false;
  for (const p of BP3_POS) CAND[p] = bp3Intercept(T, pos0[p], KIN[p], PERC[p], { ground: fair && sm.end !== 'over' && sm.end !== 'over_bounce' });
  // 走者の初めの状態（接触の時点）
  const bk = bp3RunKin(I.batter, true, side), RUN = [];
  if (I.dReactB) bk.react = bp3C(bk.react + bp3N(I.dReactB, 0), 0.05, 0.6); // P4：内野安打の能力・特殊能力（打者走者の出だし。仮）
  RUN.push({ who: 'B', id: bk.id, from: 0, rk: bk, u0: 0, t0: bk.react, target: 1, out: false, scored: false, isB: true });
  const forced = [!!runnersIn[0], !!(runnersIn[0] && runnersIn[1]), !!(runnersIn[0] && runnersIn[1] && runnersIn[2])];
  runnersIn.forEach((r, i) => { if (!r) return; const rk = bp3RunKin(r, false, side), lead = [K.lead1, K.lead2, K.lead3][i] + K.sec; RUN.push({ who: 'R' + (i + 1), id: rk.id, from: i + 1, rk, u0: (i + 1) * BP.D + lead, t0: rk.react, target: i + 1, out: false, scored: false, forced: forced[i], isB: false }); });
  if (I.hitRun && runnersIn[0]) { const r1 = RUN.find(x => x.from === 1); if (r1) { r1.u0 = BP.D + K.hrLead; r1.t0 = -0.4; } }
  if (BU) bp5BuntRunners(RUN, BU, outs0);
  const runnerOf = from => RUN.find(x => x.from === from);
  // ---- 本塁打・エンタイトルツーベース・ファウル（規則） ----
  const airC = BP3_POS.filter(p => CAND[p].air && !CAND[p].air.dive), airD = BP3_POS.filter(p => CAND[p].air && CAND[p].air.dive);
  const pickAir = () => {
    let best = null; for (const p of airC) { const c = CAND[p].air, cost = -Math.min(c.margin, 0.8) + 0.04 * BP3_PRIO_AIR[p]; if (!best || cost < best.cost) best = { p, c, cost }; }
    if (!best) for (const p of airD) { const c = CAND[p].air, cost = -c.margin + 0.04 * BP3_PRIO_AIR[p]; if (!best || cost < best.cost) best = { p, c, cost }; }
    return best;
  };
  const catchKind = c => typ === 'PU' ? 'popup' : (typ === 'LD' || typ === 'GB') && c.sp > K.spLiner0 ? 'liner' : 'fly';
  // 空中で捕る機会（フェア・ファウルとも。フェンスの手前で捕る＝本塁打を捕る、もここ）
  let caught = null, tries = 0, dropAt = null, pAir = pickAir();
  const logs = out.log;
  if (pAir) {
    const k = KIN[pAir.p], kind = catchKind(pAir.c), pc = bp3PCatch(k, kind, pAir.c, geo), u = R.catchU();
    const std = bp3Intercept(T, pos0[pAir.p], bp3Kin(null, pAir.p, true), 0, { ground: false }).air, pcs = std ? bp3PCatch(bp3Kin(null, pAir.p, true), kind, std, geo).p : 0;
    const okStd = !!(std && std.margin >= K.errStdMargin && pcs >= K.errStdP), pUse = pRoutine(pc.p, okStd); if (EM !== 1) logs.errMul = { m: +EM.toFixed(4), routine: okStd, p0: +pc.p.toFixed(4), p: +pUse.toFixed(4) };
    tries++; Object.assign(logs, { primaryFielderId: k.id, primaryPos: pAir.p, firstTouchAt: +pAir.c.t.toFixed(3), catchMode: kind + (pAir.c.dive ? '・飛びこみ' : ''), margin: +pAir.c.margin.toFixed(3), pCatch: +pc.p.toFixed(4), wall: pc.wall, ordinaryEffortModel: std ? { margin: +std.margin.toFixed(3), pCatch: +pcs.toFixed(4) } : null });
    out.primary = { pos: pAir.p, id: k.id, mode: 'air', t: pAir.c.t, margin: pAir.c.margin, pCatch: pc.p, kind };
    // 内野フライ（規則）：一・二塁か満塁、2アウト未満、内野手が普通に捕れる高いフライ
    const iff = typ === 'PU' && outs0 < 2 && runnersIn[0] && runnersIn[1] && fair && !BP3_OF[pAir.p] && pAir.c.margin >= K.iffMargin && sm.apex && sm.apex.z >= K.iffApex;
    if (iff) { out.flags.iff = true; Q.push({ t: Math.max(0.5, pAir.c.t - 1.0), type: 'iff', actor: pAir.p, cause: '内野フライの宣告' }); }
    if (u < pUse) { caught = { p: pAir.p, c: pAir.c, kind }; logs.securedAt = +pAir.c.t.toFixed(3); Q.push({ t: pAir.c.t, type: 'catch', actor: pAir.p, id: k.id, cause: kind }); }
    else {
      const ok = okStd;
      dropAt = { p: pAir.p, c: pAir.c, err: ok, kind }; logs.failureReason = ok ? '普通に捕れる球を落とした' : (pAir.c.dive ? '飛びこんだが捕れなかった' : '難しい球で捕れなかった');
      Q.push({ t: pAir.c.t, type: 'drop', actor: pAir.p, id: k.id, cause: logs.failureReason });
      if (iff) { caught = { p: pAir.p, c: pAir.c, kind, iffDrop: true }; } // 内野フライは落としても打者アウト
    }
  }
  if (!caught && !dropAt) {
    if (sm.end === 'over') return bp3Finish(out, Q, RUN, outs0, { code: 'HR', hitB: 4, cause: 'フェンスを越えた（本塁打）', allScore: true, rbi: true }, runnersIn);
    if (sm.end === 'over_bounce' || (sm.end === 'dead' && fair)) return bp3Finish(out, Q, RUN, outs0, { code: '2B', grd: true, hitB: 2, cause: '跳ねてフェンスを越えた（エンタイトルツーベース：打者と走者に2つの塁）', award: 2, rbi: true }, runnersIn);
    if (!fair) { out.code = 'FOUL'; Q.push({ t: sm.hang || T.tEnd, type: 'foul', cause: 'ファウル' }); return bp3Close(out, Q); }
  }
  if (caught && !fair && !caught.iffDrop) { /* ファウルフライの捕球：アウト（下で処理） */ }
  if (dropAt && !fair) { out.code = 'FOUL'; out.flags.foulDrop = true; Q.push({ t: dropAt.c.t, type: 'foul', cause: 'ファウルフライを落とした（ファウル）' }); if (dropAt.err) out.credits.E.push(dropAt.p); return bp3Close(out, Q); }
  // ---- 空中で捕った：打者アウト。2アウト未満ならタッチアップ ----
  if (caught) {
    const tC = caught.c.t, fk = KIN[caught.p];
    const snap = RET ? new Map(RUN.map(r => [r, { u0: r.u0, t0: r.t0 }])) : null; // P5：接触の時点の走者の位置（帰塁の距離に使う）
    const ev = Q.push({ t: tC, type: 'out', who: 'B', id: bk.id, base: 0, how: caught.iffDrop ? 'iff' : 'fly', by: caught.p, cause: caught.iffDrop ? '内野フライ（落としても打者アウト）' : '飛球を捕った' });
    out.credits.PO.push(caught.p);
    RUN[0].out = true; RUN[0].outEv = ev;
    const outsAfter = outs0 + 1;
    if (outsAfter >= 3) { RUN.forEach(r => { if (!r.isB) r.target = r.from; }); return bp3Finish(out, Q, RUN, outs0, { code: caught.kind === 'liner' ? 'LO' : 'FO', hitB: 0, flyOut: true, inPlay: true }, runnersIn); }
    // タッチアップ：三塁走者（と二塁走者）。走者は捕るまで塁にいる（2アウト未満）
    const secure = { p: caught.p, x: caught.c.x, y: caught.c.y, t: tC };
    const r3 = runnerOf(3), r2 = runnerOf(2);
    const plans = [];
    for (const r of [r3, r2]) {
      if (!r || caught.iffDrop || (snap && snap.get(r).t0 < 0)) continue; // P5：投球と同時に走っていた走者（スクイズの三塁走者）はタッチアップしない
      const nb = r.from + 1; if (nb === 3 && r3 && !r3.goTag) continue;
      r.u0 = r.from * BP.D; r.t0 = tC + K.tagReact;
      const est = bp3ThrowTo(KIN, pos0, secure, nb, fk, R, true);
      const margin = est.outReady - bp3Arrive(r, nb), thr = nb === 4 ? K.tagHomeStd : K.goStd;
      if (margin >= thr) { r.goTag = true; r.target = nb; plans.push({ r, nb, est }); }
    }
    RUN.forEach(r => { if (!r.isB && !r.goTag) r.target = r.from; });
    // P5：帰塁（41章）。タッチアップしない走者は、捕った時点の位置から塁へもどる（もどる時間を消さない）。守備は、もどる走者とタッチアップの走者の、見込みの大きいほうへ1回だけ投げる
    const rets = RET ? bp5Returns(RUN, snap, tC, typ, sm, caught, BU) : [];
    let retPick = null;
    if (rets.length) {
      for (const x of rets) { x.est = bp3ThrowTo(KIN, pos0, secure, x.r.from, fk, R, false); x.pOut = bp3Sig((x.tRet - x.est.outReady) / K.sigDec); }
      const best = rets.slice().sort((a, b) => b.pOut - a.pOut || b.r.from - a.r.from)[0];
      const pTag = plans.length ? bp3Sig((plans[0].est.outReady - bp3Arrive(plans[0].r, plans[0].nb)) / -K.sigDec) * (plans[0].nb === 4 ? K.vHome : 1) : 0;
      out.log.returns = rets.map(x => ({ who: x.r.who, from: x.r.from, pos: +x.pos.toFixed(2), tRet: +x.tRet.toFixed(3), pOut: +x.pOut.toFixed(3) }));
      if (best.pOut >= 0.08 && best.pOut >= pTag) retPick = best;
    }
    if (retPick) bp5RetThrow(out, Q, KIN, pos0, secure, retPick, fk, R, RUN, tC);
    // 守備側：タッチアップの走者の一番先の塁に投げる（見込みのアウトの確率が低ければ投げない）
    else if (plans.length) {
      const lead = plans[0], pOut = bp3Sig((lead.est.outReady - bp3Arrive(lead.r, lead.nb)) / -K.sigDec);
      if (pOut >= 0.08) bp3DoThrow(out, Q, KIN, pos0, secure, lead.r, lead.nb, fk, R, true, RUN);
    }
    const sf = !!(r3 && r3.goTag && !r3.out);
    return bp3Finish(out, Q, RUN, outs0, { code: caught.kind === 'liner' ? 'LO' : 'FO', hitB: 0, flyOut: true, sf, inPlay: true }, runnersIn);
  }
  // ---- 地面の球（ゴロ・落ちた飛球・フェンスに当たった球）：最初に捕る野手 ----
  let sec = null;
  if (dropAt) { // 落とした球：同じ野手が拾い直す
    const k = KIN[dropAt.p], delay = BP3_OF[dropAt.p] ? K.dropOF + K.dropOFr * R.runnerU() : K.bobIF + K.bobIFr * R.runnerU();
    sec = { p: dropAt.p, x: dropAt.c.x, y: dropAt.c.y, t: dropAt.c.t + delay, err: dropAt.err, recovered: true, kind: 'drop' };
    Q.push({ t: sec.t, type: 'secure', actor: sec.p, id: k.id, cause: '落とした球を拾った' });
  } else {
    let best = null;
    for (const p of BP3_POS) { const c = CAND[p].gnd; if (!c) continue; const cost = c.t - 0.1 * Math.min(Math.max(c.margin, 0), 1); if (!best || cost < best.cost - 0.12 || (Math.abs(cost - best.cost) <= 0.12 && BP3_PRIO_GND[p] < BP3_PRIO_GND[best.p])) best = { p, c, cost }; }
    if (!best) { out.ok = false; out.err = 'どの野手も球に届かない（異常）'; return bp3Close(out, Q); }
    const k = KIN[best.p], c = best.c; let tSec = c.t, err = false;
    const inf = !BP3_OF[best.p] && Math.hypot(c.x, c.y) < 50;
    Object.assign(logs, { primaryFielderId: k.id, primaryPos: best.p, firstTouchAt: +c.t.toFixed(3), catchMode: (c.rest ? '止まった球' : 'ゴロ・跳ねた球') + (c.dive ? '・飛びこみ' : ''), margin: +c.margin.toFixed(3) });
    out.primary = { pos: best.p, id: k.id, mode: 'ground', t: c.t, margin: c.margin };
    if (inf && !c.rest) { // 内野手のゴロの捕球（はじく・取り直す）
      const stdK = bp3Kin(null, best.p, true), std = bp3Intercept(T, pos0[best.p], stdK, 0, { air: false }).gnd, pcs = std ? bp3PCatch(stdK, 'ground', std, geo).p : 0;
      let c2 = c; logs.ordinaryEffortModel = std ? { margin: +std.margin.toFixed(3), pCatch: +pcs.toFixed(4) } : null;
      const okG = !!(std && std.margin >= K.errStdMargin && pcs >= K.errStdP);
      while (tries < K.maxTry) {
        tries++; const pc = bp3PCatch(k, 'ground', c2, geo); if (tries === 1) logs.pCatch = +pc.p.toFixed(4);
        const pG = pRoutine(pc.p, okG); if (EM !== 1 && tries === 1) logs.errMul = { m: +EM.toFixed(4), routine: okG, p0: +pc.p.toFixed(4), p: +pG.toFixed(4) };
        if (R.catchU() < pG) break;
        const delay = K.bobIF + K.bobIFr * R.runnerU(); err = !!(std && std.margin >= K.errStdMargin && pcs >= K.errStdP);
        logs.failureReason = err ? '普通に捕れるゴロをはじいた' : '難しいゴロをはじいた';
        Q.push({ t: tSec, type: 'drop', actor: best.p, id: k.id, cause: logs.failureReason }); tSec += delay; c2 = Object.assign({}, c2, { margin: 0.5, sp: 3, dive: false });
      }
    }
    if (!inf && BP3_OF[best.p] && K.wallPick > 0 && sm.wall && Number.isFinite(sm.wall.t) && sm.wall.t <= c.t) { tSec += K.wallPick; logs.wallPick = K.wallPick; } // P6：フェンスに当たった球を拾う
    sec = { p: best.p, x: c.x, y: c.y, t: tSec, err, inf, dive: !!c.dive, kind: inf ? 'ground_if' : 'ground_of' };
    logs.securedAt = +tSec.toFixed(3);
    Q.push({ t: tSec, type: 'secure', actor: best.p, id: k.id, cause: inf ? 'ゴロを捕った' : '打球を拾った' });
  }
  out.primary.securedAt = sec.t;
  // 役割（08章）：捕る人・ベースカバー・中継
  out.roles = bp3Roles(sec, pos0);
  const fk = KIN[sec.p];
  const infieldPlay = !BP3_OF[sec.p] && Math.hypot(sec.x, sec.y) < 50 && sec.kind !== 'drop' || (sec.kind === 'drop' && !BP3_OF[sec.p]);
  if (infieldPlay) return bp3InfieldPlay(out, Q, KIN, pos0, sec, fk, RUN, runnersIn, outs0, R, I, typ);
  return bp3OutfieldPlay(out, Q, KIN, pos0, sec, fk, RUN, runnersIn, outs0, R, I, T);
}
// ベースカバーの役割
function bp3Roles(sec, pos0) {
  const p = sec.p, right = sec.x > 0, R = { [p]: '捕球' };
  const set = (k, v) => { if (!R[k]) R[k] = v; };
  if (BP3_OF[p]) { set(right ? '2B' : 'SS', '中継'); set(right ? 'SS' : '2B', '二塁のカバー'); set('1B', '一塁'); set('3B', '三塁'); set('C', '本塁'); set('P', '本塁・三塁のバックアップ'); }
  else { set('C', '本塁'); if (p === '1B') set('P', '一塁のカバー'); else set('1B', '一塁'); if (p === 'SS' || p === '3B') set('2B', '二塁のカバー'); else set('SS', '二塁のカバー'); set('3B', '三塁'); for (const o of ['LF', 'CF', 'RF']) set(o, 'バックアップ'); }
  return R;
}
// 塁 b に入る野手（受け手）とその準備ができる時刻
function bp3Receiver(KIN, pos0, sec, b) {
  const K = BP3_K, p = sec.p, right = sec.x > 0;
  let who = b === 4 || b === 0 ? 'C' : b === 1 ? (p === '1B' ? 'P' : '1B') : b === 2 ? ((p === 'SS' || p === '3B' || (!right && p !== '2B')) ? '2B' : 'SS') : (p === '3B' ? 'SS' : '3B');
  if (b === 2 && (p === '2B' || p === 'SS')) { const dSelf = Math.hypot(sec.x - BP3_BASEXY[2][0], sec.y - BP3_BASEXY[2][1]); if (dSelf < 5) who = p; }
  if (b === 1 && p === '1B') { const dSelf = Math.hypot(sec.x - BP3_BASEXY[1][0], sec.y - BP3_BASEXY[1][1]); if (dSelf < 8) who = '1B'; }
  if (b === 1 && pos0.__c1 && who !== p && p !== pos0.__c1) who = pos0.__c1;
  if (b === 2 && pos0.__c2 && who !== p && p !== pos0.__c2) who = pos0.__c2;
  if (b === 3 && pos0.__c3 && who !== p && p !== pos0.__c3) who = pos0.__c3; // 三塁手が前に出たときは遊撃手が三塁に入る // P5：バントで一塁手が前に出たときは二塁手が一塁に入る（同じ野手が捕球と塁のカバーを兼ねない：BP-097）
  const k = KIN[who], start = who === p ? [sec.x, sec.y] : pos0[who], bxy = BP3_BASEXY[b], d = Math.hypot(start[0] - bxy[0], start[1] - bxy[1]);
  const ready = who === p ? sec.t + bp3Cover(k, Math.max(0, d - 0.5)) : K.coverReact + bp3Cover(Object.assign({}, k, { vMax: k.vMax * K.coverV }), Math.max(0, d - 0.5));
  return { who, ready, self: who === p };
}
// 送球の見込み（乱数なし）。tag：タッチが要るか
function bp3ThrowTo(KIN, pos0, sec, b, fk, R, tag) {
  const K = BP3_K, rc = bp3Receiver(KIN, pos0, sec, b), bxy = BP3_BASEXY[b];
  if (rc.self) { const t = rc.ready; return { rc, direct: true, tRel: t, tArr: t, outReady: t + (tag ? K.recvTag : 0.02), dist: 0, relay: null }; }
  const d = Math.hypot(sec.x - bxy[0], sec.y - bxy[1]), tRel = sec.t + fk.transfer + (sec.dive ? K.trDive : 0);
  let tArr = tRel + bp3Flight(fk, d), relay = null;
  if (d > K.relayD) { // 中継：中継の野手を通したほうが早ければ中継
    const rp = (sec.x > 0 ? '2B' : 'SS'), rk = KIN[rp], f = 0.6, mid = [sec.x + (bxy[0] - sec.x) * (1 - f), sec.y + (bxy[1] - sec.y) * (1 - f)];
    const d1 = Math.hypot(sec.x - mid[0], sec.y - mid[1]), d2 = Math.hypot(mid[0] - bxy[0], mid[1] - bxy[1]);
    const t2 = tRel + bp3Flight(fk, d1) + K.relayTr + bp3Flight(rk, d2);
    if (t2 < tArr) { tArr = t2; relay = { pos: rp, id: rk.id, d1, d2, mid }; }
  }
  const tagT = tag ? (rc.who === 'C' ? bp3C(K.recvTagC - K.kTagC * (KIN.C.tag - 50), 0.15, 0.45) : K.recvTag) : K.recvForce;
  return { rc, direct: !relay, tRel, tArr, outReady: Math.max(tArr, rc.ready) + tagT, dist: d, relay, tagT };
}
// 実際に投げる（送球のずれを1回引く）。ずれが大きいと受け手が補う時間が増え、とても大きいと悪送球（失策）
function bp3DoThrow(out, Q, KIN, pos0, sec, runner, b, fk, R, tag, RUN) {
  const K = BP3_K, est = bp3ThrowTo(KIN, pos0, sec, b, fk, R, tag), thrower = est.relay ? KIN[est.relay.pos] : fk;
  const em = R.errMul != null ? R.errMul : 1, dLast = est.relay ? est.relay.d2 : est.dist, sd = est.rc.self ? 0 : bp3AccSd(thrower, dLast) * (em !== 1 ? Math.sqrt(em) : 1), off = est.rc.self ? 0 : R.throwOff(sd); // P4：失策の倍率は送球のずれの広がりにも
  const res = { b, est, off: +off.toFixed(3), sd: +sd.toFixed(3), wild: false, out: false, runner: runner ? runner.who : null };
  if (!est.rc.self) {
    Q.push({ t: est.tRel, type: 'throw', actor: sec.p, base: b, cause: est.relay ? `中継（${est.relay.pos}）を通して${bp3BaseName(b)}へ` : `${bp3BaseName(b)}へ送球` });
    if (est.relay) Q.push({ t: est.tRel + bp3Flight(KIN[sec.p], est.relay.d1) + K.relayTr, type: 'throw', actor: est.relay.pos, base: b, cause: '中継の送球' });
  }
  if (Math.abs(off) > K.accWild) {
    res.wild = true; Q.push({ t: est.tArr, type: 'receive', actor: est.rc.who, base: b, cause: '悪送球（受け手が捕れない）' });
    out.credits.E.push(est.relay ? est.relay.pos : sec.p); out.credits.TE.push(est.relay ? est.relay.pos : sec.p); out.flags.throwErr = true; return res;
  }
  const adj = Math.abs(off) > K.accAdj ? (Math.abs(off) - K.accAdj) * K.kAdj : 0, outReady = est.outReady + adj;
  Q.push({ t: Math.max(est.tArr, est.rc.ready) + adj, type: 'receive', actor: est.rc.who, base: b, cause: adj ? 'それた送球を受けた' : '送球を受けた' });
  res.outReady = outReady;
  if (runner) {
    const arr = bp3Arrive(runner, b); res.arrive = arr;
    if (bp3Ms(outReady) < bp3Ms(arr)) { // 同じ時刻（1 ms）なら走者のセーフ（試験に書いた規則）
      res.out = true; runner.out = true; runner.target = b;
      const ev = Q.push({ t: outReady, type: 'out', who: runner.who, id: runner.id, base: b, how: tag ? 'tag' : 'force', force: !tag, by: est.rc.who, cause: `${bp3BaseName(b)}で${tag ? 'タッチアウト' : 'フォースアウト'}` });
      runner.outEv = ev; out.credits.PO.push(est.rc.who); if (!est.rc.self) out.credits.A.push(sec.p); if (est.relay) out.credits.A.push(est.relay.pos);
    }
  }
  return res;
}
const bp3BaseName = b => ['本塁', '一塁', '二塁', '三塁', '本塁'][b] || '?';
// ---- 内野のゴロ（11・12章）：どこに投げるか → 送球 → 併殺の二つめ ----
function bp3InfieldPlay(out, Q, KIN, pos0, sec, fk, RUN, runnersIn, outs0, R, I, typ) {
  const K = BP3_K, B = RUN[0], r1 = RUN.find(r => r.from === 1), r2 = RUN.find(r => r.from === 2), r3 = RUN.find(r => r.from === 3);
  // 走者の動き（接触の時点の判断。結果は知らない）
  if (outs0 === 2) RUN.forEach(r => { if (!r.isB) r.target = r.from + 1; }); // 2アウトは打ったら走る
  else {
    if (r1) r1.target = 2;
    if (r2) r2.target = r2.forced ? 3 : r2.from;
    if (r3) { if (r3.forced) r3.target = 4; else if (I.shift !== 'in') { r3.target = 4; r3.t0 += 0.15; } else r3.target = 3; }
  }
  if (I.bunt && typeof I.bunt === 'object') bp5BuntTargets(RUN, I.bunt, outs0); // P5：バント（送りバントは一・二塁走者が次の塁へ。スクイズの三塁走者は本塁へ。セーフティの三塁走者は2アウトのときだけ）
  if (r3 && r3.target === 3) { r3.u0 = 3 * BP.D + K.lead3; }
  if (r2 && r2.target === 2) { r2.u0 = 2 * BP.D + K.lead2; }
  // 選べる送球先：一塁（打者）・二塁（一塁走者のフォース）・三塁（一・二塁走者のフォース）・本塁（満塁のフォース、または三塁走者が走った）
  const opts = [];
  const add = (b, runner, tag, val) => { const e = bp3ThrowTo(KIN, pos0, sec, b, fk, R, tag), arr = bp3Arrive(runner, b), p = bp3Sig((arr - e.outReady) / K.sigDec); opts.push({ b, runner, tag, val, est: e, arr, pOut: p, score: p * val }); };
  add(1, B, false, 1.0);
  if (r1 && r1.target === 2) add(2, r1, false, K.v2B);
  if (r2 && r2.target === 3 && r2.forced) add(3, r2, false, K.v3B);
  if (r3 && r3.target === 4) add(4, r3, !r3.forced, K.vHome);
  if (I.bunt && typeof I.bunt === 'object' && r2 && r2.target === 3 && !r2.forced) add(3, r2, true, K.v3B); // P5：バント（二塁走者だけ）：三塁でのタッチプレーもえらべる
  // 併殺の見込み（二塁のフォースのあと一塁へ）
  for (const o of opts) if (o.b === 2 && outs0 < 2) {
    const piv = KIN[o.est.rc.who], tPiv = o.est.outReady + bp3C(K.pivot - K.kPivotHnd * (piv.hnd - 50), K.pivotLo, K.pivotHi), d = Math.hypot(BP3_BASEXY[2][0] - BP3_BASEXY[1][0], BP3_BASEXY[2][1] - BP3_BASEXY[1][1]);
    const rc1 = bp3Receiver(KIN, pos0, { p: o.est.rc.who, x: BP3_BASEXY[2][0], y: BP3_BASEXY[2][1], t: tPiv }, 1);
    const ready = Math.max(tPiv + bp3Flight(piv, d), rc1.ready) + K.recvForce, pDP = bp3Sig((bp3Arrive(B, 1) - ready) / K.sigDec);
    o.pDP = pDP; o.score += o.pOut * pDP * K.vDP;
  }
  let pick;
  if (outs0 === 2) pick = opts.slice().sort((a, b) => b.pOut - a.pOut || a.b - b.b)[0]; // 2アウト：一番確かなアウト
  else pick = opts.slice().sort((a, b) => b.score - a.score || a.b - b.b)[0];
  const lead = opts.find(o => o.b === pick.b);
  out.log.decision = { options: opts.map(o => ({ base: o.b, pOut: +o.pOut.toFixed(3), pDP: o.pDP != null ? +o.pDP.toFixed(3) : undefined, score: +o.score.toFixed(3) })), pick: pick.b, note: '見込み（乱数なし・結果を知らない）でえらんだ' };
  let res = null;
  if (pick.pOut < K.dHold && pick.b === 1) { Q.push({ t: sec.t + 0.3, type: 'hold', actor: sec.p, cause: '間に合わないので投げない' }); out.flags.noThrow = true; }
  else res = bp3DoThrow(out, Q, KIN, pos0, sec, lead.runner, lead.b, fk, R, lead.tag, RUN);
  // 併殺の二つめ
  if (res && res.out && lead.b === 2 && outs0 + 1 < 3) {
    const piv = KIN[res.est.rc.who], tPiv = res.outReady + bp3C(K.pivot - K.kPivotHnd * (piv.hnd - 50), K.pivotLo, K.pivotHi);
    const s2 = { p: res.est.rc.who, x: BP3_BASEXY[2][0], y: BP3_BASEXY[2][1], t: tPiv - piv.transfer, dive: false };
    const e2 = bp3ThrowTo(KIN, pos0, s2, 1, piv, R, false), p2 = bp3Sig((bp3Arrive(B, 1) - e2.outReady) / K.sigDec);
    out.log.decision.pivot = { pOut: +p2.toFixed(3) };
    if (p2 >= 0.15) { const r2nd = bp3DoThrow(out, Q, KIN, pos0, s2, B, 1, piv, R, false, RUN); if (r2nd.out) { out.flags.dp = true; out.credits.DP.push(sec.p, res.est.rc.who, r2nd.est.rc.who); } }
  }
  // 悪送球：全員がもう1つ進む（打者もふくむ）
  if (res && res.wild) { out.flags.wild = true; RUN.forEach(r => { if (!r.out) r.target = Math.min(4, Math.max(r.target, r.isB ? 1 : r.from) + 1); }); }
  // 二塁走者（フォースでない）：右方向のゴロで一塁へ投げたら三塁へ
  if (r2 && !r2.forced && outs0 < 2 && res && lead.b === 1 && sec.x > -3 && !r2.out && !(r3 && r3.target === 3)) { r2.target = 3; r2.t0 = Math.max(r2.t0, res.est.tRel); }
  const batterOut = B.out, someOut = RUN.some(r => r.out && !r.isB);
  let code, flags = {};
  if (batterOut) code = 'GO';
  else if (res && res.wild && sec.err === false && !someOut) { code = 'ROE'; }
  else if (someOut) code = 'FC';
  else if (sec.err) code = 'ROE';
  else if (res && res.wild) code = 'ROE';
  else { code = '1B'; flags.inf = true; }
  if (out.flags.dp) flags.dp = true;
  return bp3Finish(out, Q, RUN, outs0, Object.assign({ code, hitB: code === '1B' ? 1 : 0, inPlay: true, ground: true, errOn: sec.err ? sec.p : null }, flags), runnersIn);
}
// ---- 外野の打球（安打・落球）：走者の判断 → 守備の送球 → 送球のあいだの進塁 ----
function bp3OutfieldPlay(out, Q, KIN, pos0, sec, fk, RUN, runnersIn, outs0, R, I, T) {
  const K = BP3_K, B = RUN[0], n1 = T.n - 1, tLand = T.t[Math.min(T.land, n1)] || 0, th = bp3N((I.launch || {}).th, 0), typ = th < 10 ? 'GB' : th < 25 ? 'LD' : th < 50 ? 'FB' : 'PU';
  // 走者が走り出す時刻（2アウト未満。2アウトは打った瞬間に走る）。どれも「見えたこと」だけで決め、打球の行き先の結果は使わない
  //  ゴロ：押し出される走者は打った瞬間に、押し出されない走者は球が内野を抜けるのを見てから。ライナー：内野を越えるまで止まる。
  //  飛球：落ちるのを見てから（深い飛球なら一・二塁走者はハーフウェイで待つ）。以前は刻みの数を秒とまちがえて、ほぼすべての打球で落ちるまで止まっていた
  const tPass = d => { for (let i = 1; i < T.n; i++) if (Math.hypot(T.x[i], T.y[i]) >= d) return T.t[i]; return T.tEnd; };
  if (outs0 < 2) {
    const carry = Math.hypot(T.x[Math.min(T.land, n1)] || 0, T.y[Math.min(T.land, n1)] || 0);
    if (typ === 'GB') { const tk = tPass(K.gbPass); RUN.forEach(r => { if (!r.isB && !r.forced) r.t0 = Math.max(r.t0, tk + r.rk.react); }); }
    else if (typ === 'LD') { const tk = Math.min(tLand, tPass(K.ldPass)); RUN.forEach(r => { if (r.isB) return; r.u0 = r.from * BP.D + (r.from === 3 ? 0 : K.ldLead); r.t0 = Math.max(r.t0, tk + r.rk.react); }); }
    else RUN.forEach(r => { if (r.isB) return; const half = r.from < 3 && carry > K.halfCarry ? K.halfway : 0; r.u0 = r.from * BP.D + (r.from === 3 ? 0 : half + 1.5); r.t0 = Math.max(r.t0, tLand + r.rk.react); });
  }
  // 判断：先の走者から。最低限の塁（押し出される塁）から、見込みの余裕がしきい値以上なら次の塁へ
  const thrBase0 = b => (outs0 === 2 ? K.go2out : (b === 4 ? K.homeGoStd : K.goStd));
  // XBH（O57u）：三塁を狙うときの余分の余裕（BPX_K.go3Add、0 なら前と同じ）と、走者の判断の見込みのずれ（BPX_K.rjOn、0 なら前と同じ）
  const X = BPX_K, thrBase = b => thrBase0(b) + (b === 3 ? X.go3Add : 0);
  const rjEps = {};
  if (X.rjOn > 0) {
    const abIn = { B: (I.batter && I.batter.ab) || {} }; runnersIn.forEach((r, i) => { abIn['R' + (i + 1)] = (r && r.ab) || {}; });
    for (const w of ['B', 'R1', 'R2', 'R3']) { const e = R.rjudge(), a = abIn[w] || {}, j = (bp3N(a.run, 50) + bp3N(a.iq, 50)) / 2; rjEps[w] = e * Math.max(0.05, X.rjSd * (1 - X.rjAb * (j - 50) / 50)); }
    out.log.rjudge = { B: +rjEps.B.toFixed(3), R1: +rjEps.R1.toFixed(3), R2: +rjEps.R2.toFixed(3), R3: +rjEps.R3.toFixed(3) };
  }
  const order = RUN.slice().sort((a, b) => b.from - a.from);
  let ceiling = 5;
  for (const r of order) {
    const minB = r.isB ? 1 : (r.forced ? r.from + 1 : r.from);
    let tgt = Math.max(minB, r.isB ? 1 : r.from);
    if (!r.isB && !r.forced && tgt < r.from + 1) tgt = r.from + 1; // 安打：前の塁が空くので少なくとも1つ
    for (let b = tgt + 1; b <= 4; b++) {
      if (b >= ceiling && b !== 4) break;
      const est = bp3ThrowTo(KIN, pos0, sec, b, fk, R, true), m = est.outReady - bp3Arrive(r, b) + (rjEps[r.who] || 0);
      if (m >= thrBase(b)) tgt = b; else break;
    }
    if (tgt >= ceiling && tgt !== 4) tgt = ceiling - 1;
    r.target = tgt; r.hitTarget = tgt; ceiling = tgt === 4 ? 5 : tgt;
  }
  // 守備：進もうとした走者のうち、見込みのアウト×重みが一番の塁へ。どれも低ければ中継に返すだけ
  const cands = RUN.filter(r => r.target > (r.isB ? 1 : r.from + (r.forced ? 1 : 1)) || (r.target === 4)).map(r => { const e = bp3ThrowTo(KIN, pos0, sec, r.target, fk, R, true), p = bp3Sig((bp3Arrive(r, r.target) - e.outReady) / K.sigDec); return { r, e, p, v: p * (r.target === 4 ? K.vHome : 1) }; });
  cands.sort((a, b) => b.v - a.v || b.r.target - a.r.target);
  let res = null;
  out.log.decision = { runners: RUN.map(r => ({ who: r.who, target: r.target })), throwTo: null };
  if (cands.length && cands[0].v >= K.dThrowV) {
    const c = cands[0]; out.log.decision.throwTo = c.r.target;
    res = bp3DoThrow(out, Q, KIN, pos0, sec, c.r, c.r.target, fk, R, true, RUN);
    // 送球のあいだの進塁：本塁へ投げたら、一塁にいる打者は二塁へ（間に合う見込みなら）
    if (!res.wild && c.r.target === 4 && B.target === 1 && !B.out && !RUN.some(r => r !== B && !r.out && r.target === 2)) {
      const tBallHome = Math.max(res.est.tArr, res.est.rc.ready), ck = KIN.C, d = Math.hypot(BP3_BASEXY[2][0], BP3_BASEXY[2][1]), t2 = tBallHome + ck.transfer + bp3Flight(ck, d) + K.recvTag;
      if (t2 - bp3Arrive(B, 2) + (rjEps.B || 0) >= K.goStd) { B.target = 2; out.flags.advOnThrow = true; } // XBH（O57u）：打者走者の見込みのずれ（切のときは 0）
    }
    if (res.wild) { out.flags.wild = true; RUN.forEach(r => { if (!r.out) r.target = Math.min(4, r.target + 1); }); }
  } else Q.push({ t: sec.t + fk.transfer, type: 'throw', actor: sec.p, base: 2, cause: '中継に返す（アウトにできる見込みがない）' });
  // 安打の種類：打者が自分の打球で着いた塁（送球のあいだ・悪送球・失策の進塁は除く）
  let hitB = B.out ? Math.max(1, B.hitTarget - 1) : B.hitTarget;
  let code = hitB >= 3 ? '3B' : hitB === 2 ? '2B' : '1B';
  if (sec.err) code = 'ROE';
  return bp3Finish(out, Q, RUN, outs0, { code, hitB: sec.err ? 0 : hitB, inPlay: true, errOn: sec.err ? sec.p : null }, runnersIn);
}
// ---- 走者の到着・得点のできごとを足して、時刻順に裁定する（13章） ----
function bp3Finish(out, Q, RUN, outs0, o, runnersIn) {
  const K = BP3_K;
  if (o.code === 'HR' || o.award) {
    const tEnd = (out.batted && (out.batted.over ? out.batted.over.t : out.batted.hang)) || 3;
    Q.push({ t: tEnd, type: o.code === 'HR' ? 'hr' : 'grd', cause: o.cause });
    const n = o.code === 'HR' ? 4 : o.award;
    RUN.forEach(r => { r.target = Math.min(4, (r.isB ? 0 : r.from) + n); r.u0 = (r.isB ? 0 : r.from) * BP.D; r.t0 = tEnd; });
  }
  // 到着のできごと（アウトになった走者は、アウトの時刻まで）
  for (const r of RUN) {
    if (r.out) continue;
    const start = r.isB ? 0 : r.from;
    for (let b = start + 1; b <= r.target; b++) {
      const t = (o.code === 'HR' || o.award) ? r.t0 + (b - start) * 0.01 : bp3Arrive(r, b);
      Q.push({ t, type: b === 4 ? 'run' : 'arrive', who: r.who, id: r.id, base: b, cause: b === 4 ? '本塁に生還' : `${bp3BaseName(b)}に着いた` });
    }
  }
  // 時刻順に処理：3つめのアウトのあとは何も数えない。3つめがフォースアウト・一塁に着く前の打者のアウトなら、そのプレーの得点はすべて無効（規則 5.08(a)）
  const evs = Q.sorted(); let outs = outs0, third = null, bAt1 = null; const runs = [], outsL = [];
  let lastT = -1, mono = true;
  for (const e of evs) {
    if (e.tms < lastT) mono = false; lastT = e.tms;
    if (third) { e.void = true; continue; }
    if (e.type === 'arrive' && e.who === 'B' && e.base === 1) bAt1 = e.tms;
    if (e.type === 'out') { outs++; outsL.push(e); if (outs >= 3) third = e; }
    if (e.type === 'run') runs.push(e);
  }
  let runsOk = runs;
  if (third) {
    const bBefore = third.who === 'B' && (bAt1 == null || bAt1 > third.tms);
    if (third.force || third.how === 'force' || bBefore || third.how === 'fly' || third.how === 'iff') { runsOk = []; if (runs.length) out.notes.push('3つめのアウトがフォースアウト・一塁に着く前の打者のアウト・飛球の捕球なので、そのプレーの得点は無効'); }
  }
  out.events = evs.map(e => { const x = { t: e.tms, type: e.type }; for (const k of ['actor', 'who', 'id', 'base', 'how', 'by', 'cause']) if (e[k] != null) x[k] = e[k]; if (e.void) x.void = true; return x; });
  out.eventsMonotonic = mono;
  out.outs = outsL.map(e => ({ who: e.who, id: e.id || '', base: e.base, how: e.how, t: e.tms }));
  out.outsAdded = outsL.length;
  const err = !!(o.errOn || out.flags.throwErr);
  out.runs = runsOk.map(e => { const r = RUN.find(x => x.who === e.who); return { who: e.who, id: e.id || '', t: e.tms, rbi: !!(o.rbi || (o.inPlay && !o.flags_noRbi && !out.flags.dp && o.code !== 'ROE' && !(err && r && r.target > (r.hitTarget || r.target)))) }; });
  if (o.code === 'GO' && out.flags.dp) out.runs.forEach(r => { r.rbi = false; });
  // 終わりの塁（3アウトでないとき）
  if (outs < 3) { for (const r of RUN) { if (r.out || r.target >= 4) continue; const b = r.target; if (b >= 1 && b <= 3) { if (out.bases[b - 1]) { out.ok = false; out.err = `同じ塁に2人（${bp3BaseName(b)}）`; } out.bases[b - 1] = r.id || r.who; out.basesWho[b - 1] = r.who; } } }
  out.code = o.code; out.hitBases = o.hitB || 0; out.flags = Object.assign(out.flags, { grd: !!o.grd, sf: !!o.sf && out.runs.some(r => r.who === 'R3'), dp: !!out.flags.dp || outsL.length >= 2, inf: !!o.inf, err });
  if (o.errOn && !out.credits.E.includes(o.errOn)) out.credits.E.push(o.errOn);
  out.thirdOut = third ? { who: third.who, how: third.how, t: third.tms } : null;
  out.inningOver = outs >= 3;
  return bp3Close(out, Q);
}
function bp3Close(out, Q) {
  if (out.primary && out.primary.react == null && typeof out._rt === 'function') out.primary.react = out._rt(out.primary.pos); // P7（A2）：記録のためだけ
  if (!out.events.length) out.events = Q.sorted().map(e => { const x = { t: e.tms, type: e.type }; for (const k of ['actor', 'who', 'id', 'base', 'how', 'by', 'cause']) if (e[k] != null) x[k] = e[k]; return x; });
  if (out.eventsMonotonic == null) out.eventsMonotonic = true;
  const fin = v => typeof v !== 'number' || Number.isFinite(v);
  out.finite = out.events.every(e => fin(e.t));
  if (!out.finite) { out.ok = false; out.err = out.err || '数でない時刻'; }
  return out;
}
// ---- ゲームの状態から入力を作る（読むだけ。fdAlign と同じ割り当てを、キャッシュを書かずに作る） ----
function bp3Fielders(ctx, F) {
  const T = F.T || {}, A = { P: F.pit }, ofs = [];
  (F.lineup || []).forEach((id, i) => { let ps = T.pos ? T.pos[id] : null; if (!ps && T.lineup && T.pos) ps = T.pos[T.lineup[i]]; if (!ps || ps === 'DH' || ps === 'P') return; if (ps === 'OF') ofs.push(id); else if (!A[ps]) A[ps] = id; });
  if (ofs.length) {
    const ps = ofs.map(id => [id, ctx.P(id)]).filter(x => x[1]);
    ps.sort((a, b) => bp3N(b[1].spd, 0) - bp3N(a[1].spd, 0)); const cf = ps.shift(); if (cf) A.CF = cf[0];
    ps.sort((a, b) => bp3N(b[1].arm, 0) - bp3N(a[1].arm, 0)); if (ps[0]) A.RF = ps[0][0]; if (ps[1]) A.LF = ps[1][0];
  }
  return A;
}
const BP3_ABK = Object.freeze(['fld', 'rng', 'arm', 'thr', 'hnd', 'jmp', 'posi', 'jud', 'iq', 'spd', 'run', 'pfd', 'bfd', 'cat', 'tag', 'cthr']);
function bp3AbOf(p) { const o = {}; for (const k of BP3_ABK) { try { o[k] = typeof abv === 'function' ? bp3N(abv(p, k), 50) : bp3N(p && p[k], 50); } catch (e) { o[k] = 50; } } return o; }
function bp3AptOf(p, pos) { if (!p) return 0.85; const main = String(p.pos || ''); if (main === pos || (main === 'OF' && BP3_OF[pos])) return 1; const sub = Array.isArray(p.sub) ? p.sub.find(x => x && (x[0] === pos || (x[0] === 'OF' && BP3_OF[pos]))) : null; if (sub) return sub[1] >= 2 ? 0.95 : 0.85; return pos === 'P' ? 1 : 0.7; }
function bp3InputFromState(st, gen, policy, park) {
  const ctx = st.ctx || {}, F = st.F || {}, A = bp3Fielders(ctx, F), fielders = {};
  for (const ps of BP3_POS) { const id = ps === 'C' ? (st.cid || A.C) : A[ps]; const p = id ? ctx.P(id) : null; fielders[ps] = { id: id || '', ab: bp3AbOf(p), apt: bp3AptOf(p, ps) }; }
  const runners = (st.bases || []).slice(0, 3).map(r => { if (!r) return null; const p = ctx.P(r.id); return { id: r.id, ab: bp3AbOf(p) }; });
  return { launch: { v: gen.v, th: gen.th, ph: gen.ph, back: gen.back, side: gen.side }, geo: park, fielders, batter: { id: String(st.b && st.b.id || ''), ab: bp3AbOf(st.b) }, side: st.side, runners, outs: st.outs, shift: policy && policy.shift || '', hitRun: !!(policy && policy.hitRun), pull: bp3AbOf(st.b).pull != null ? bp3AbOf(st.b).pull : (typeof abv === 'function' ? bp3N(abv(st.b, 'pull'), 50) : 50) };
}
// 旧判定と物理の結果の対応（くらべるためだけ）
function bp3LegacyCode(r) { const c = r && r.c; if (!c) return '?'; if (c === '1B' && r.inf) return '1B内'; return c; }
function bp3PhysCode(res) { if (!res.ok) return 'ERR'; if (res.code === '1B' && res.flags.inf) return '1B内'; if (res.code === '2B' && res.flags.grd) return '2B規'; return res.code; }
function bp3DiffWhy(res, leg) {
  const pc = bp3PhysCode(res), H = c => /^(1B|2B|3B|HR)/.test(c), O = c => /^(GO|FO|LO|FC)$/.test(c), out = [];
  if (pc === leg) return out;
  if (pc === 'FOUL') { out.push({ k: '打球生成', why: '物理ではファウル（旧判定はインプレー）' }); return out; }
  if (leg === 'HR' || pc === 'HR') { out.push({ k: '打球生成', why: leg === 'HR' ? '旧判定は本塁打、物理では越えない' : '物理ではフェンスを越える' }); return out; }
  if (H(leg) && O(pc)) out.push({ k: res.primary && res.primary.mode === 'air' ? '捕球' : '到達・送球', why: `旧判定は安打、物理では${res.log.primaryPos || ''}が処理してアウト` });
  else if (O(leg) && H(pc)) out.push({ k: '到達', why: `旧判定は凡打、物理ではどの野手も間に合わない・送球が間に合わない` });
  else if (H(leg) && H(pc)) out.push({ k: '走塁', why: `安打の種類がちがう（旧判定 ${leg}、物理 ${pc}）` });
  else if (leg === 'ROE' || pc === 'ROE') out.push({ k: '捕球・送球', why: `失策のちがい（旧判定 ${leg}、物理 ${pc}）` });
  else out.push({ k: '記録', why: `凡打の種類がちがう（旧判定 ${leg}、物理 ${pc}）` });
  return out;
}
// ===== P5（追加プレー・個別に解放）：バント（43章 EXT）・帰塁（41章 MUST）。係数はすべて仮（校正は P6） =====
// どれも、入力に bunt・xp.doubleoff がないときは呼ばれない（P4 と同じ結果・同じ乱数）。
const BP5_K = Object.freeze({
  sacRead: 0.10,       // 送りバント・セーフティ：走者は球が地面に転がったのを見てから走る（走者の反応に足す秒）
  sqStart: -0.45,      // スクイズ：三塁走者は投手が投げると同時に走る（打った時刻からさかのぼった秒）
  safetyB: 0.15,       // セーフティ：打者が打ちながら走り出す（打者の反応から引く秒）
  charge: 24, chargeShift: 16, chargeAng: 42, // バントを予想して前に出た一塁手・三塁手（本塁からの距離 m・角度）。バントシフトはさらに前
  pIn: 15.5,           // 投げたあとの投手（本塁から m）
  preMove: 4.5,        // バントの構えを見てから打つまで（約0.6秒）に、塁に入る野手が動いておく距離（m）
  antReact: 0.12,      // バントを予想した投手・捕手・一塁手・三塁手の反応を早める（秒）
  kBfd: 0.002, kPfd: 0.002, // チームのバント守備（bfd）・投手の守備（pfd）1あたり反応を早める秒（旧方式の送りバントの式で守る側にあった項）
  retReact: 0.5,       // 帰塁：捕ったのを見てから走り出すまで（走者の反応の倍率。止まっていた走者）
  halfFly: 7.5,        // 深い飛球のハーフウェイ（塁から m。外野の打球の走者と同じ 6＋1.5）
  flyHold: 1.5,        // 浅い飛球：走者は打球を見てから塁の近く（塁から m。外野の打球の走者と同じ 1.5）までもどって待つ
  ldRead: 0.5,         // ライナー：走者は打った瞬間に止まり、まだ空中にあると分かってから（反応＋この秒）塁の近く（P3 の ldLead）へもどり始める
});
function bp5BuntRunners(RUN, BU, outs0) {
  const K = BP3_K, K5 = BP5_K, B = RUN[0];
  if (BU.type === 'safety') B.t0 = Math.max(0.05, B.t0 - K5.safetyB);
  for (const r of RUN) {
    if (r.isB) continue;
    if (BU.type === 'squeeze' && r.from === 3) { r.u0 = 3 * BP.D + K.lead3; r.t0 = K5.sqStart; continue; }
    if (outs0 < 2) r.t0 = r.rk.react + K5.sacRead;
  }
}
function bp5BuntAlign(pos0, BU, rin, outs0) {
  const K5 = BP5_K, sh = String(BU.shift || ''), wheel = sh === 'bunt', expect = BU.type === 'sac' || wheel;
  pos0.P = [0, K5.pIn];
  if (!expect) return;
  // 塁に入る野手は、バントの構えを見てから打つまでに、その塁へ preMove だけ動いておく（止まった所から走り出すのではない）
  const toward = (ps, b) => { const a = pos0[ps], t = BP3_BASEXY[b], dx = t[0] - a[0], dy = t[1] - a[1], d = Math.hypot(dx, dy), m = Math.min(K5.preMove, Math.max(0, d - 1)); pos0[ps] = d > 0 ? [a[0] + dx / d * m, a[1] + dy / d * m] : a; };
  const r1 = !!rin[0], r2 = !!rin[1], d = wheel ? K5.chargeShift : K5.charge;
  pos0['1B'] = bp3Pol(d, K5.chargeAng);
  // 三塁手：一・二塁の普通の守り（バントシフトでない）では三塁のフォースのために三塁の近くに残る。ほかは前に出る
  const third3B = r1 && r2 && !wheel;
  if (!third3B) pos0['3B'] = bp3Pol(d, -K5.chargeAng); else pos0['3B'] = bp3Pol(26, -43);
  pos0.__c1 = '2B'; toward('2B', 1); // 一塁は二塁手が入る（BP-097：前に出た一塁手は塁のカバーを兼ねない）
  if (r2 && !third3B) { pos0.__c3 = 'SS'; toward('SS', 3); } // 三塁手が前に出たら、三塁は遊撃手
  else { pos0.__c2 = 'SS'; toward('SS', 2); } // 二塁は遊撃手
}
function bp5BuntKin(k, p, BU) {
  const K = BP3_K, K5 = BP5_K, expect = BU.type === 'sac' || String(BU.shift || '') === 'bunt';
  if (!(p === 'P' || p === 'C' || p === '1B' || p === '3B')) return;
  let d = (expect ? K5.antReact : 0) + K5.kBfd * (bp3N(BU.bfd, 50) - 50) + (p === 'P' ? K5.kPfd * (bp3N(BU.pfd, 50) - 50) : 0);
  k.tReact = bp3C(k.tReact - d, K.reactLo * 0.5, K.reactHi);
}
function bp5BuntTargets(RUN, BU, outs0) {
  if (outs0 >= 2) return; // 2アウトは打ったら全員走る（P3 のまま）
  const r3 = RUN.find(x => x.from === 3), r3stay = !!(r3 && !(BU.type === 'squeeze' || r3.forced));
  for (const r of RUN) {
    if (r.isB) continue;
    if (r.from === 3) { r.target = r3stay ? 3 : 4; if (BU.type === 'squeeze') r.t0 = BP5_K.sqStart; }
    else if (r.from === 2) r.target = r.forced || !r3stay ? 3 : 2;
    else r.target = 2;
  }
}
// 走者が時刻 t（走り出しからの秒）までに進む距離（bp3RunT の逆）
function bp5RunS(rk, t) { if (t <= 0) return 0; const ta = rk.vMax / rk.acc; return t <= ta ? 0.5 * rk.acc * t * t : 0.5 * rk.acc * ta * ta + rk.vMax * (t - ta); }
// 帰塁の候補：タッチアップしない走者の、捕った時点の位置ともどる時刻（乱数なし）
function bp5Returns(RUN, snap, tC, typ, sm, caught, BU) {
  if (caught.iffDrop) return [];
  const K = BP3_K, K5 = BP5_K, D = BP.D, out = [], deep = Number.isFinite(sm.carry) && sm.carry > K.halfCarry, fly = typ === 'FB' || typ === 'PU';
  for (const r of RUN) {
    if (r.isB || r.goTag || r.out) continue;
    const s0 = snap.get(r), base = r.from * D, moving = s0.t0 < 0;
    let pos;
    // 止まっていた走者が捕るまでに動いた位置：打球（見えること）だけで決め、捕れるかどうかの結果は使わない（41章）
    const toward = (hold, tS) => { const mv = tC > tS ? bp5RunS(r.rk, tC - tS) : 0; return s0.u0 > hold ? Math.max(hold, s0.u0 - mv) : Math.min(hold, s0.u0 + mv); };
    if (moving) { const run = bp5RunS(r.rk, tC - s0.t0); pos = s0.u0 + run; if (fly && !BU) pos = Math.min(pos, base + K5.halfFly + 4); pos = Math.min(pos, (r.from + 1) * D + 3); }
    else if (BU) pos = s0.u0; // バントの小飛球：接触の時点のリードの位置で止まる
    else if (fly) pos = r.from < 3 ? toward(base + (deep ? K5.halfFly : K5.flyHold), r.rk.react) : base; // 飛球：見てから、深ければハーフウェイへ、浅ければ塁の近くへ
    else pos = toward(base + (r.from < 3 ? Math.min(K.ldLead, s0.u0 - base) : 0), r.rk.react + K5.ldRead); // ライナー：止まる。まだ空中なら塁の近く（三塁走者は塁）へもどり始める（外野の打球の走者と同じ位置）
    const dist = pos - base; if (dist <= 0.5) continue;
    const tRet = tC + r.rk.react * K5.retReact + (moving ? r.rk.turn : 0) + bp3RunT(r.rk, dist);
    out.push({ r, pos: dist, tRet, moving });
  }
  return out;
}
// 帰塁する走者の塁へ投げる（送球のずれを1回引く）。塁に触れればアウト（how:'retouch'。フォースアウトではない＝時刻のプレー）
function bp5RetThrow(out, Q, KIN, pos0, sec, x, fk, R, RUN, tC) {
  const K = BP3_K, est = x.est, thrower = est.relay ? KIN[est.relay.pos] : fk, em = R.errMul != null ? R.errMul : 1, b = x.r.from;
  const dLast = est.relay ? est.relay.d2 : est.dist, sd = est.rc.self ? 0 : bp3AccSd(thrower, dLast) * (em !== 1 ? Math.sqrt(em) : 1), off = est.rc.self ? 0 : R.throwOff(sd);
  out.log.retThrow = { who: x.r.who, base: b, off: +off.toFixed(3), sd: +sd.toFixed(3), self: !!est.rc.self };
  if (!est.rc.self) {
    Q.push({ t: est.tRel, type: 'throw', actor: sec.p, base: b, cause: `帰塁する走者の${bp3BaseName(b)}へ送球` });
    if (est.relay) Q.push({ t: est.tRel + bp3Flight(KIN[sec.p], est.relay.d1) + K.relayTr, type: 'throw', actor: est.relay.pos, base: b, cause: '中継の送球' });
  }
  if (Math.abs(off) > K.accWild) { // 悪送球：走者は塁にもどったあと、次の塁へ1つ進む
    Q.push({ t: est.tArr, type: 'receive', actor: est.rc.who, base: b, cause: '悪送球（受け手が捕れない）' });
    const e = est.relay ? est.relay.pos : sec.p; out.credits.E.push(e); out.credits.TE.push(e); out.flags.throwErr = true;
    // 打者はアウト。アウトでない走者はみな1つ先へ（同じ塁に2人にしない）。もどる走者は塁に触れてから。失策の進塁は打点にしない
    for (const r of RUN) { if (r.isB || r.out) continue; r.hitTarget = r.target; if (r === x.r) { r.u0 = b * BP.D; r.t0 = x.tRet; } else if (!r.goTag) { r.u0 = r.from * BP.D; r.t0 = Math.max(est.tArr, tC) + r.rk.react; } r.target = Math.min(4, r.target + 1); }
    out.flags.wild = true; return;
  }
  const adj = Math.abs(off) > K.accAdj ? (Math.abs(off) - K.accAdj) * K.kAdj : 0, outReady = est.outReady + adj;
  Q.push({ t: Math.max(est.tArr, est.rc.ready) + adj, type: 'receive', actor: est.rc.who, base: b, cause: adj ? 'それた送球を受けた' : '送球を受けた' });
  if (bp3Ms(outReady) < bp3Ms(x.tRet)) {
    x.r.out = true; x.r.target = b;
    x.r.outEv = Q.push({ t: outReady, type: 'out', who: x.r.who, id: x.r.id, base: b, how: 'retouch', force: false, by: est.rc.who, cause: `${bp3BaseName(b)}にもどる前に塁に触れられた（帰塁のアウト）` });
    out.credits.PO.push(est.rc.who); if (!est.rc.self) out.credits.A.push(sec.p); if (est.relay) out.credits.A.push(est.relay.pos);
    out.credits.DP.push(sec.p, est.rc.who); out.flags.doubleOff = true;
  }
}
const BP3_COVERAGE = Object.freeze([
  { k: 'commit', t: 'P3-1 は計算だけ。試合の結果・成績・守備記録には使わない（P3-2 の physics-v1 で、選んだ人だけ）', st: '仕様' },
  { k: 'bunt', t: 'バント・スクイズ・セーフティバント（EXT・P5）', st: '未対応' },
  { k: 'steal', t: '盗塁・牽制・暴投・捕逸（いまの方式のまま。P5）', st: '未対応' },
  { k: 'doubleoff', t: 'ライナーで飛び出した走者の併殺（ライナーでは走者は塁から動かないとしている）', st: '未対応' },
  { k: 'rundown', t: '挟殺・二つめ以降の送球（併殺の一塁への送球と、安打のあいだの本塁送球のあとの二塁進塁だけ扱う）', st: '一部' },
  { k: 'reverse', t: '一塁で打者をアウトにしたあとの、ほかの走者へのタッチの送球（3-6 など）', st: '未対応' },
  { k: 'collide', t: '野手どうしの衝突・お見合い・声かけ（担当は時刻と優先の規則で1人に決める）', st: '簡略' },
  { k: 'ballout', t: '悪送球がスタンドに入ったときの2つの塁の安全進塁（悪送球はいつも全員1つ進む）', st: '簡略' },
  { k: 'appeal', t: '塁の踏み忘れ・アピール・妨害・走塁妨害', st: '未対応' },
  { k: 'review', t: 'リクエスト（暫定の判定と確定の判定）。physics-v1 では既存の経路のまま', st: '未対応' },
  { k: 'fatigue', t: '疲労・けがの影響（BODY）は野手の動きに入れていない', st: '未対応' },
  { k: 'calib', t: 'P6：係数の一部（内野・外野の反応、ゴロの届く範囲・捕球、送球の持ちかえ・悪送球、併殺、走者の判断）を legacy（同じ版・同じ年代・同じ球団・同じ種）のシーズン成績に合わせて校正した。実際の NPB の打球・守備の測定値での校正ではない。ほかの係数は仮のまま（台帳：getPhysicsCalibration）', st: '校正（P6）' },
  { k: 'move', t: 'P6：野手の動きは後退だけ補正する（向きを変える時間と、後ろ向きに走る速さの落ち）。横移動・方向転換・動きの途中の速さの持ちこし・捕球姿勢の種類（正面・逆シングル・スライディングなど）は未対応', st: '一部（P6）' },
  { k: 'wall', t: 'P6：フェンスに当たった球を拾うときは決まった時間を足すだけ。はね返りの向き・強さのばらつき（クッションボール）・フェンス際の捕球の失敗は入れていない', st: '簡略（P6）' },
  { k: 'sf', t: 'P6：犠飛が legacy より多い（校正の種で1試合あたり約 +0.2）。外野手の送球と三塁走者のタッチアップの判断の係数は校正していない', st: '既知の差（P6）' },
  { k: 'rbi', t: '打点・自責点の細かい規則（失策がなくても生還した走者の打点など）。いまの方式と同じ簡略', st: '簡略' },
]);
const BP3 = Object.freeze({ VER: BP3_VER, K: BP3_K, POS: BP3_POS, COVERAGE: BP3_COVERAGE, align: bp3Align, kin: bp3Kin, reach: bp3Reach, cover: bp3Cover, path: bp3Path, intercept: bp3Intercept, pCatch: bp3PCatch, arrive: bp3Arrive, runKin: bp3RunKin, resolve: bp3Resolve, inputFromState: bp3InputFromState, legacyCode: bp3LegacyCode, physCode: bp3PhysCode, diffWhy: bp3DiffWhy, BASEXY: BP3_BASEXY,
  // 単体試験だけが使う中の関数（どれも純粋：試合の状態・試合の乱数に触れない）
  _t: Object.freeze({ newOut: bp3NewOut, queue: bp3Queue, finish: bp3Finish, close: bp3Close, draws: bp3Draws, throwTo: bp3ThrowTo, doThrow: bp3DoThrow, receiver: bp3Receiver, roles: bp3Roles, runT: bp3RunT, flight: bp3Flight, fielders: bp3Fielders, pol: bp3Pol, std: BP3_STD }) });
try { if (typeof window !== 'undefined' && !window.__HEADLESS) window.__bp3 = BP3; } catch (e) { }
