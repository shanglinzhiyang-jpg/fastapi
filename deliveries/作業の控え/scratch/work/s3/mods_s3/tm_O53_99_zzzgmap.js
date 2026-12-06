// ===== BASEBALL PHYSICS 1.0 — P4（統合）：能力・特殊能力・球場・配球を、物理の打球の入力へ写す層 =====
// 仕様書 16章（能力を物理パラメータへ写像する層）・48章（配球AIとの接続・二重計上の禁止）・49章（特殊能力の物理マッピング）・
// 58章（球場）・61章（P4 統合）・BP-113〜115。
//
// なぜ要るか：physics-v1 では、インプレーの打球の結果を物理で決めなおす。旧方式でインプレーの結果を決めていた計算
// （本塁打の率 pHR・BABIP・ゴロの割合・失策の率。buildMatchup の中）は、物理の経路では使われない。物理の打球の生成（P2）が
// 読んでいたのは、選手の素のミート・パワー・バットコントロール・弾道・引っぱり・投手のゴロ傾向・投球の位置・球の質だけだった。
// そのため、場面の補正（勝負強さ・対左など）・特殊能力・チーム特性・試合采配・ボールの飛び・球場の空調・ラッキーゾーン・
// 1035 の配球の効果（打者の得意なコース・読み）が、物理の打球には入っていなかった（P3-2 の coverage に「未対応（P4）」と書いた分）。
//
// やり方（係数は旧方式の式そのものから決める。名前から意味を推して作らない）：
//   ・旧方式の値のうち、物理が自前で持つ部分（素のミート・パワー・バットコントロール・弾道の型・引っぱり・投手のゴロ傾向・
//     投球の位置と球の質・守備側の野手の能力と位置・走者の足・球場の形）は引く。残りだけを、次の3つの経路で物理へ入れる。
//     ①接触の質（ミート換算）：旧方式の BABIP の式で、ミート 1 は 0.05/50 → BABIP の差 d はミート 1000×d に当たる。
//        1035 の接触の質（m.contact の第1引数）は .105×quality と、打者の頭脳（ゲームの設定・初期設定でオン）のときの +0.002 を写す（基準の .004 は旧方式の基準の値なので写さない）。
//     ②打球の速さ（パワー換算）：場面・特殊能力などでパワーに足した値（buildMatchup の aPow など）をそのまま。
//     ③飛び（風の換算）：旧方式の本塁打の倍率 m は、飛距離 dm＝ln(m)×carryPerLn（m）に直し、打球の向きに沿った風（仮想の風）として物理の軌道に入れる。
//        P4・P5 の carryPerLn はゲーム自身の換算（tm_O35_10_hrvenue：飛距離 1 m で本塁打 約3.5％ → 1/0.035＝28.6 m）だった。
//        P6：物理の本塁打はこの換算で倍率の約2.3倍の強さで反応した（同じ打球で倍率を ±20％ 変えて測った：η＝2.27）。
//        物理の反応が旧方式と同じ（η＝1）になる 11 m に校正した（tm_O53_99_zzzical.js の台帳）。
//        風は飛ぶ時間の長いフライほど効くので、本塁打の倍率をゴロ・ライナーの安打にまで広げない。
//        P6.1（map 5）：本塁打の倍率（旧方式の残り・構え・1035 の接触の質・インプレーあたりの補正・ミートの漏れ）は、飛びではなくパワー（②）へ入れる：dPow＋＝ln(m)×powPerLn。
//        理由（決まった入力で測った反応・g3/dpow135.json）：物理では飛び（仮想の風）が二塁打も強く動かす（飛び −5 m：本塁打 ln −0.64・二塁打 ln −0.34）。
//        パワーなら同じ本塁打の変化で二塁打の変化が約半分（dPow −15：本塁打 −0.43・二塁打 −0.17）で、本塁打の少ない環境での反応も過敏にならない（飛び −15 m で −2.83、dPow −60 で −1.65）。
//        年代の差（統一球の本塁打の倍率など）がこの経路を通るので、飛びのままでは本塁打の少ない年代で二塁打が legacy より大きく減っていた（P6.1 の診断）。
//        本当の空気の流れ（試合の風の設定・ドームの空調）だけは、飛び（風）のまま入れる。
//     ④打ち出しの角度：旧方式のゴロの割合の足し引き g は、物理の弾道の型と同じ係数（BP2_GEN.thGo＝60度）で −60×g 度。
//     ⑤失策：旧方式の失策の率のうち、物理の野手の能力にない部分（チームの捕球 cat・送球×・エラー癖・球団の設備・
//        球場の失策の補正・お笑い球団）を、普通に捕れる球の捕球の失敗と送球のずれへの倍率にする。
//   ・球場の分（本塁打・安打の出やすさ PARK_PF・左右の非対称）は写さない。物理では球場の形で決まる（二重に入れない：BP-115）。
//     甲子園のラッキーゾーンは球場の形（tm_O53_99_zzzbphys）、ドームの空調は③の風で入れる。
//   ・旧方式の頭打ち（本塁打・BABIP のなだらかな上限）は、物理の部分にも同じ頭打ちをかけてから引くので、差だけが残る。
//   ・写した量はすべて打球ごとの記録（getContactLog の map）に残し、なぜその打球になったかを説明できるようにする。
//   ・写した量には上限がある（BPM_K.lim）。上限で切ったときは記録に残す（黙って切らない）。
// 対象外（理由つきで coverage に書く）：二塁打・三塁打の割合だけを決める能力（ギャップ・三塁打・二塁打の特殊能力・弾道の型の d2）、
//   本塁打を直接決める番外の特殊能力（ど真ん中・芯を外しても被弾：旧経路のまま。tm_O53_99_zzzephys）。
// 乱数：この層は乱数を使わない（ゲームの乱数にも物理の乱数にも触れない）。ゲームの状態を書きかえない（読むだけ）。
// 係数：powPerLn・carryPerLn・conLeak・lim は P6.1 で校正（台帳 BP61_CAL）、qHr・pbipRef・pbipLo は旧方式の式から写した値、ほかは仮（校正していない）。legacy・shadow の試合の結果は変わらない（shadow は物理の記録が変わるだけ）。
const BPM_VER = Object.freeze({ model: 'bp-1.1', map: 5 }); // map：写像の式の版（2：打者の頭脳の底上げを足した。3（P6）：飛びの換算 carryPerLn を物理の反応から校正した。4（P6.1）：本塁打の経路に 1035 の接触の質と「インプレーあたり」の補正を足し、打球の生成 G3 に合わせて換算を校正した。5（P6.1）：本塁打の経路を飛び（仮想の風）からパワー（打球の速さの上のすそ）へ移した。試合の風・ドームの空調だけが飛び）
const BPM_K = Object.freeze({
  hrBase: 0.0198, hrPow: 1.38, hrGb: 0.3, hrPull: 0.35, hrCap0: 0.045, hrCapC: 0.035, hrLo: 0.002, hrHi: 0.12, // buildMatchup の pHR の式・頭打ち
  bab0: 0.291, babCon: 0.05, babSpd: 0.02, babDef: 0.03, babPull: 0.022, babRng: 0.025, babK: -0.0105, babLo: 0.2, babHi: 0.4, babCapHi: 0.295, babCapLo: 0.255, babCapC: 0.035, babCapCLo: 0.045, // BABIP の式・頭打ち
  bctCon: 0.12, // 旧方式：バットコントロール 1 につきミート +0.12（物理は qBct で自前に持つので引く）
  conPerBab: 1000, // BABIP 0.001 ＝ ミート 1（0.05/50 の逆数）
  qCon: 0.105, // 1035 の接触の質 quality → BABIP（leadResponse の m.contact の .105×quality）
  qBrain: 0.002, // 1035 の打者の頭脳（ゲームの設定 batterBrain＝2。初期設定でオン）のときの m.contact の底上げ（leadResponse の (brain?.002:0)）。第1引数の .004 は旧方式の基準の値（物理の基準は P6 で校正）なので写さない
  carryPerLn: 9, // 本塁打の倍率 m → 飛距離 ln(m)×carryPerLn m。P6.1 で打球の生成 G3 に合わせて校正（P6 は 11 m・P4・P5 は 28.6 m）。map 5 からは試合の風・ドームの空調だけに使う
  powPerLn: 37, // P6.1（map 5）：本塁打の倍率 m → パワー ln(m)×powPerLn。打球の生成 G3 の決まった入力で dPow を ±15・±30 動かした本塁打の ln の傾き（1点あたり 約0.027）の逆数（g3/dpow135.json）
  qHr: 1.40, // 1035 の接触の質 quality → 本塁打の倍率 exp(1.40×quality)（leadResponse の power）。物理が自前で持つ部分（ど真ん中・球の質）は引いた残り（nn）だけ
  conLeak: 0.00668, // P6.1：写像のミート（dCon）1 あたりの、物理の本塁打の ln の増え方（打球の生成 G3 の決まった入力で測った反応）。旧方式ではミートは本塁打を変えないので、この分を飛びから引く（二重の計上をしない：CE-010）
  pbipRef: 0.74, pbipLo: 0.12, // 旧方式の本塁打は m.hr×power／max(0.12, 1−四球−三振−死球)（インプレーあたり）。基準のインプレーの割合 0.74 からの差を ln で本塁打の経路へ
  thPerGo: 60, // ゴロの割合 1 → 打ち出し角 −60 度（BP2_GEN.thGo と同じ）
  goNob: 0.06, goSfA: 0.1, goGisei: 0.06, goAdvance: 0.065, // fieldContact のゴロの割合の式・leadResponse の進塁打の構え
  errBase: 0.026, errCat: 0.6, errThr: 0.5, errP: 0.22, errEq: 0.3, xArm: 6, // fieldContact の失策の率の式・abTeam の送球×
  ifhReact: 0.08, ifhContact: 0.06, ifhSbking: 0.04, // 内野安打：打者走者の一塁への出だし（秒）。仮
  postureLn: { power: Math.log(1.18), protect: Math.log(0.8) }, // leadResponse の構え（本塁打の power の倍率）
  windRef: { vKmh: 158, th: 28 }, // 仮想の風の換算に使う基準のフライ
  lim: { con: 150, pow: 80, th: 15, carry: 30, wind: 18, err: 30, react: 0.25, fld: 30 }, // P6.1：con 45→120（G3 は芯を外した打球の持ち上げが tanh でなだらかに飽和するので、上限で切る必要がない。P6 は 2004年で 49％ が上限で切れていた）・carry 25→30・wind 15→18。map 5：pow 30→80・con 120→150（本塁打の経路がパワーに入るため。校正の年度の打席の文脈で、上限で切られる打席を 5% 以下にする：CE-012。con は G3 の tanh で飽和するので結果はほとんど変わらない）
});
const BPM_S = { n: 0, clip: {}, skip: {}, kWind: null };
const bpmN = (x, d) => { const v = Number(x); return Number.isFinite(v) ? v : d; };
const bpmC = (x, a, b) => x < a ? a : x > b ? b : x;
const bpmAb = (p, k) => { try { return bpmN(typeof abv === 'function' ? abv(p, k) : p && p[k], 50); } catch (e) { return 50; } };
const bpmHas = (p, k) => { try { return typeof hasT === 'function' ? hasT(p, k) : !!(p && p.tr && p.tr.indexOf(k) >= 0); } catch (e) { return false; } };
function bpmReset() { BPM_S.n = 0; BPM_S.clip = {}; BPM_S.skip = {}; BPM_S.fld = 0; BPM_S.glove = 0; }
function bpmClip(o, k, v, lim) { const c = bpmC(v, -lim, lim); if (c !== v) { o.clip[k] = +v.toFixed(3); BPM_S.clip[k] = (BPM_S.clip[k] || 0) + 1; } return c; }
// ---- 仮想の風：飛距離 dm（m）にあたる、打球の向きの風の速さ（m/s）。基準のフライで「風 1 m/s あたりの飛距離の差」を物理で測る ----
function bpmKWind() {
  if (BPM_S.kWind) return BPM_S.kWind;
  const R = BPM_K.windRef, th = R.th, back = BP2_GEN.spBack0 + BP2_GEN.spBackTh * th;
  const carry = w => { const g = Object.assign({}, BP.PARK_STD, { wind: [0, w, 0] }); const f = BP.fly(BP.launch(R.vKmh / 3.6, BP.U.deg2rad(th), 0, { back, side: 0 }), g, { noWall: true }); return f.summary.firstLand ? f.summary.firstLand.dist : NaN; };
  const c0 = carry(0), c2 = carry(2), k = (c2 - c0) / 2;
  BPM_S.kWind = { k: Number.isFinite(k) && k > 0.1 ? k : 2.5, c0, c2, ref: R };
  return BPM_S.kWind;
}
function bpmWindFor(dm, phDeg) {
  if (!dm) return { w: 0, vec: [0, 0, 0] };
  const K = bpmKWind(), w = bpmC(dm / K.k, -BPM_K.lim.wind, BPM_K.lim.wind), a = BP.U.deg2rad(bpmN(phDeg, 0));
  return { w, vec: [w * Math.sin(a), w * Math.cos(a), 0] };
}
// ---- 1035 の接触の質（leadResponse の quality）を、同じ式で読みなおす（読むだけ。1035 の関数は置きかえない） ----
// 物理が自前で持つ部分（ど真ん中の .18 → 投球の位置、球の質 −stuff×.17 → BP2 の qStuff）を引いた残りを返す
function bpmQuality(st, q, policy) {
  const x = st.duel, brain = !!(x && x.g && x.g.flags && x.g.flags.b), pol = policy || {};
  const timing = pol.manual && !pol.manualBall ? pol.timing : undefined;
  const pred = brain ? .22 : leadExpectation(st.read, q.t, q.z);
  const guess = pol.aim ? ((pol.aim === 'brk' ? q.t !== 'st' : pol.aim === q.t) ? .16 : -.10) : 0;
  const quality = (timing == null ? 0 : clamp((5 - timing) / 13, -.55, .3) + (pol.target === q.z ? .12 : 0)) + (st.heat[q.z] - 1) * .98 + (q.z === 4 ? .18 : 0) + (pred - .22) * .43 + (brain ? (x.plan.t === q.t ? .025 : -.015) * x.plan.strength + (x.seen.t === q.t ? .015 : -.040) + (pol.aim ? guess : 0) : guess) - st.pitcher.stuff[q.j] * .17 + (brain || q.t === 'st' ? 0 : (abv(st.b, 'brkA') - 50) * .0025) + (st.faced >= 3 ? (pred - .22) * .16 : 0);
  const sh = pol.shift, adam = sh === 'pull' ? -(abv(st.b, 'pull') - 45) * .00045 : sh === 'of_deep' ? .009 : sh === 'in' ? .012 : 0;
  const arg = .004 + (brain ? .002 : 0) + .105 * quality + adam + (pol.swing === 'contact' ? .012 : 0); // 旧方式の m.contact の第1引数（試験で照合する）
  const native = (q.z === 4 ? .18 : 0) - st.pitcher.stuff[q.j] * .17;
  return { quality, native, nn: quality - native, arg, brain, posture: brain && x.reaction ? x.reaction.posture : null };
}
// ---- 旧方式の本塁打の率のうち、物理が自前で持つ部分（パワー・投手のゴロ傾向・引っぱり・弾道の型）と球場の分だけで作った値 ----
function bpmHrNative(m, b, p, ctx, bottom) {
  const K = BPM_K, X = m.bpx, TR = typeof trtInfo === 'function' ? trtInfo(b) : { hr: 1 }, nrm = typeof TRT_NORM !== 'undefined' ? bpmN(TRT_NORM.hr, 1) : 1;
  let h = K.hrBase * Math.exp(K.hrPow * (bpmN(X.bpow, 50) - 50) / 50 - K.hrGb * (bpmAb(p, 'gb') - 50) / 50 + K.hrPull * (bpmAb(b, 'pull') - 50) / 50) * bpmN(TR.hr, 1) * nrm;
  let park = 1; try { if (ctx.pfHR) park *= bpmN(bottom ? ctx.pfHR.h : ctx.pfHR.a, 1); if (ctx.pk && typeof pkHand === 'function') park *= pkHand(ctx.pk, b, p); } catch (e) { }
  h *= park;
  if (h > K.hrCap0) h = K.hrCap0 + K.hrCapC * (1 - Math.exp(-(h - K.hrCap0) / K.hrCapC));
  return { v: bpmC(h, K.hrLo, K.hrHi), park };
}
function bpmBabNative(m, b, F, ctx) {
  const K = BPM_K, X = m.bpx, T = (F && F.T) || {}, TR = typeof trtInfo === 'function' ? trtInfo(b) : { bab: 0 }, nrm = typeof TRT_NORM !== 'undefined' ? bpmN(TRT_NORM.bab, 0) : 0;
  let v = K.bab0 + K.babCon * (bpmN(X.bcon, 50) - 50) / 50 + K.babSpd * (bpmN(b && b.spd, 50) - 50) / 50 - K.babDef * (bpmN(T.def, 50) - 50) / 50 + K.babK - K.babPull * (bpmAb(b, 'pull') - 50) / 50 + bpmN(TR.bab, 0) + nrm - K.babRng * (bpmN(T.rng, 50) - 50) / 50 + (ctx && ctx.pfHR ? bpmN(ctx.pfHit, 0) : 0);
  v = bpmC(v, K.babLo, K.babHi);
  if (v > K.babCapHi) v = K.babCapHi + K.babCapC * (1 - Math.exp(-(v - K.babCapHi) / K.babCapC)); else if (v < K.babCapLo) v = K.babCapLo - K.babCapCLo * (1 - Math.exp(-(K.babCapLo - v) / K.babCapCLo));
  return v;
}
// お笑い球団（owaErr）を、状態を書きかえずに読む（owaErr は試合の最初の呼び出しで記録の欄を作る。ここでは作らない）
function bpmOwa(ctx, F, inn) {
  try {
    const N = ctx && ctx.N, S = ctx && ctx.S; if (!N || !S || typeof owaOn !== 'function' || !owaOn(N) || !toraKindR()) return null;
    if (!F || !F.T || F.T.id !== 'T') return null;
    // owaStore と同じ値を、記録の欄を作らずに読む（その年の欄がまだないときは、owaStore が作るはずの初めの値で考える）
    const Z = N.tm, O0 = Z && Z.tora && Z.tora.owa, y = bpmN(S.y, 0);
    const O = O0 && O0.y === y ? O0 : { y, last: 0, target: 8 + (hashStr(`owa|${S.y}`) % 20), key: null, act: 0 };
    const key = TM_CUR.gid; let act = O.act; if (O.key !== key) { const g = tmTeamGames(S, 'T') + 1; act = g >= O.target && g <= O.last + 30 ? 1 : 0; }
    if (!act) return null; if (bpmN(F.err, 0) >= 3) return -1; return inn >= 8 ? 0.6 : 0.16;
  } catch (e) { return null; }
}
function bpmErr(st, fielders) {
  const K = BPM_K, ctx = st.ctx || {}, F = st.F || {}, T = F.T || {}, pkE = ctx.pk ? bpmN(ctx.pk.err, 1) : 1;
  let nXarm = 0; try { for (const ps of Object.keys(fielders || {})) { const id = fielders[ps] && fielders[ps].id; const p = id && ctx.P ? ctx.P(id) : null; if (p && bpmHas(p, 'x_arm')) nXarm++; } } catch (e) { }
  const foEq = T.fo ? bpmN(T.fo.eq, 0) : 0, errP = bpmN(T.errP, 0);
  // 物理にない部分：チームの捕球（cat）・送球×の人数・エラー癖の人数・球団の設備・球場の失策の補正
  const lnNon = -K.errCat * (bpmN(T.cat, 50) - 50) / 50 + K.errThr * (K.xArm * nXarm) / 50 + K.errP * errP - K.errEq * foEq;
  const owa = bpmOwa(ctx, F, st.inn);
  if (owa === -1) return { mul: 0, why: 'お笑い球団：この試合はもう失策しない', owa, nXarm, errP, foEq, pkE };
  if (owa != null) { const full = K.errBase * pkE * Math.exp(-K.errCat * (bpmN(T.cat, 50) - 50) / 50 - K.errThr * (bpmN(T.thr, 50) - 50) / 50 - 0.5 * (bpmN(T.hnd, 50) - 50) / 50 + K.errP * errP - K.errEq * foEq); return { mul: bpmC(owa / Math.max(1e-4, full), 0, K.lim.err), why: `お笑い球団：失策の率 ${owa}（旧方式のこの場面の率 ${full.toFixed(4)} の倍率）`, owa, nXarm, errP, foEq, pkE }; }
  return { mul: bpmC(pkE * Math.exp(lnNon), 0, K.lim.err), why: '', owa: null, nXarm, errP, foEq, pkE };
}
// ---- 1つの打球の写像。st・d・q・policy・out はゲームのもの（読むだけ）。geo は球場の形 ----
function bpmMap(st, q, policy, geo) {
  const K = BPM_K, m = st && st.model, b = (st && st.b) || {}, p = (st && st.p) || {}, ctx = (st && st.ctx) || {}, F = (st && st.F) || {};
  const o = { v: BPM_VER.map, ok: false, dCon: 0, dPow: 0, dTh: 0, carry: 0, wind: 0, errMul: 1, dReactB: 0, parts: {}, clip: {}, why: [] };
  if (!m || !m.bpx) { o.why.push('打席の計算の値（bpx）がない：写像なし'); BPM_S.skip.noBpx = (BPM_S.skip.noBpx || 0) + 1; return o; }
  const X = m.bpx, P = o.parts;
  // ① 接触の質（ミート換算）
  P.conSit = bpmN(X.bcon, 50) - bpmN(X.con0, 50) - K.bctCon * (bpmAb(b, 'bct') - 50); // 場面・特殊能力・リーグの環境などでミートに足した分（バットコントロールの分は物理が自前）
  P.babRes = bpmN(m.babip, 0) - bpmBabNative(m, b, F, ctx); // BABIP のうち物理にない部分（足・守備・引っぱり・弾道の型・球場は引いた）
  P.conBab = K.conPerBab * P.babRes;
  let Q = null; try { Q = bpmQuality(st, q, policy); } catch (e) { o.why.push('1035 の接触の質を読めない：' + String(e && e.message || e).slice(0, 80)); }
  P.q = Q ? +Q.nn.toFixed(4) : null; P.conQ = Q ? K.conPerBab * K.qCon * Q.nn : 0; o.qArg = Q ? Q.arg : null;
  P.conBrain = Q && Q.brain ? K.conPerBab * K.qBrain : 0; // 1035 の打者の頭脳がオンのときの接触の質の底上げ（m.contact の第1引数の＋0.002）
  o.dCon = bpmClip(o, 'con', P.conSit + P.conBab + P.conQ + P.conBrain, K.lim.con);
  // ② 打球の速さ（パワー換算）：場面でパワーに足した分（③の本塁打の経路を足してから上限で切る）
  P.powSit = bpmN(X.bpow, 50) - bpmN(X.pow0, 50);
  // ③ 本塁打の経路（map 5：パワーへ）と飛び（試合の風・ドームの空調だけ）
  const nat = bpmHrNative(m, b, p, ctx, !!st.bottom);
  P.hrRes = Math.log(Math.max(1e-6, bpmN(m.hr, nat.v)) / nat.v); P.parkHR = +nat.park.toFixed(4); // 本塁打の倍率のうち物理にない部分（ln）
  P.lnPosture = Q && Q.posture && K.postureLn[Q.posture] ? K.postureLn[Q.posture] : 0; // 構え（leadResponse の power の倍率）
  P.lnQ = Q ? K.qHr * Q.nn : 0; // P6.1（map 4〜）：1035 の接触の質の本塁打の経路（旧方式の power の exp(1.40×quality) のうち物理が自前で持たない部分）
  const pb = 1 - bpmN(m.walk, 0) - bpmN(m.k, 0) - bpmN(m.hbp, 0); P.pbip = +pb.toFixed(4);
  P.lnPbip = Math.log(K.pbipRef / Math.max(K.pbipLo, pb)); // インプレーあたりの補正（旧方式の本塁打は m.hr×power／インプレーの割合）
  P.lnLeak = -K.conLeak * o.dCon; // 写像のミート（BABIP の経路）が物理の打球の速さを通して本塁打に漏れる分を引く（旧方式のミートは本塁打を変えない：CE-010）
  P.hrLn = P.hrRes + P.lnPosture + P.lnQ + P.lnPbip + P.lnLeak;
  P.powHr = K.powPerLn * P.hrLn;
  o.dPow = bpmClip(o, 'pow', P.powSit + P.powHr, K.lim.pow);
  let fc = 0, fcK = 1; try { fc = st.g && st.g.final && st.g.final.environment ? bpmN(st.g.final.environment.flyCarry, 0) : 0; fcK = typeof finalHigh === 'function' && q ? (finalHigh(q.z) ? 1 : 0.55) : 1; } catch (e) { }
  P.carryEnv = fc && geo && !geo.indoor ? K.carryPerLn * Math.log(1 + fc * fcK) : 0; // 試合の風の設定（屋外の球場だけ。ドームは風なし）。旧方式と同じく、高めの球は 1、ほかは 0.55 倍
  if (fc && geo && geo.indoor) o.why.push('試合の風の設定はドームの中なので入れない（旧方式はドームでも入れていた）');
  P.carryAc = 0; try { const home = ctx.home; if (home && typeof DOME !== 'undefined' && DOME.includes(home) && typeof acOf === 'function' && ctx.N) { const A = acOf(ctx.N, home), mm = st.bottom ? A[3] : A[4]; P.carryAc = K.carryPerLn * Math.log(bpmN(mm, 1)); P.ac = { k: A[0], m: mm }; } } catch (e) { }
  o.carry = bpmClip(o, 'carry', P.carryEnv + P.carryAc, K.lim.carry);
  // ④ 打ち出しの角度（ゴロの割合）
  const bs = st.bases || [], outs = bpmN(st.outs, 0);
  P.goA = bpmN(X.goA, 0); P.goNob = -K.goNob * (bpmAb(p, 'nob') - 50) / 50;
  P.goSf = bs[2] && outs < 2 ? -(K.goSfA * (bpmAb(b, 'sfA') - 50) / 50 + (bpmHas(b, 'gisei') ? K.goGisei : 0)) : 0;
  P.goAdv = Q && Q.posture === 'advance' ? K.goAdvance : 0;
  o.dTh = bpmClip(o, 'th', -K.thPerGo * (P.goA + P.goNob + P.goSf + P.goAdv), K.lim.th);
  // ⑤ 内野安打（打者走者の出だし。仮）
  P.react = -(K.ifhReact * (bpmAb(b, 'ifh') - 50) / 50 + (bpmHas(b, 'contact') ? K.ifhContact : 0) + (bpmHas(b, 'sbking') ? K.ifhSbking : 0));
  o.dReactB = bpmClip(o, 'react', P.react, K.lim.react);
  o.ok = true; BPM_S.n++;
  for (const k of ['dCon', 'dPow', 'dTh', 'carry', 'dReactB']) o[k] = +o[k].toFixed(4);
  for (const k of Object.keys(P)) if (typeof P[k] === 'number') P[k] = +P[k].toFixed(4);
  return o;
}
// 失策の倍率（野手がそろってから。bp3InputFromState のあと）
function bpmErrInto(st, I, o) { try { const E = bpmErr(st, I.fielders); o.errMul = +E.mul.toFixed(4); o.parts.err = { nXarm: E.nXarm, errP: E.errP, foEq: E.foEq, pkErr: E.pkE, owa: E.owa }; if (E.why) o.why.push(E.why); I.errMul = o.errMul; } catch (e) { o.why.push('失策の倍率を作れない：' + String(e && e.message || e).slice(0, 80)); } }
// ---- 守備の写像：チーム単位の守備の補正（特殊能力・チーム特性）を、物理の野手の能力へ ----
// なぜ要るか：物理の野手（BP3）は野手の個人の能力（BP3_ABK）を読む。旧方式は、チームの守備の値（abTeam の rng・thr・ofa・hnd・cat、
// 先発の守備力 def）に、チーム単位の足し引き（レーザービーム ofa+12、送球× thr−6、ほかの特殊能力・チーム特性のパッチ）を入れて使う。
// この足し引きは野手の個人の能力にないので、そのままでは物理の打球に入らない（黙って消える）。
// やり方（名前から意味を推さない。旧方式の式の値の差だけを使う）：
//   ・チームの値（F.T。旧方式が実際に使った値）と、同じ先発の野手の個人の能力から abTeam の数の式（足し引きなし）で作りなおした値の差 Δ。
//   ・Δ を、その値を作った守備位置（同じ重みの位置）を、いま守っている野手の能力に足す。交代がなければ、足したあとの野手の能力から abTeam の式で
//     作りなおすと F.T の値になる（rng は 0.8×rng＋0.2×jmp の重みつき平均なので、各野手に Δ/0.8）。旧方式のチームの値は試合の初めの先発で作ったまま
//     交代では変わらないので、交代で入った野手にも同じ Δ を入れる（どの位置が交代の野手かは記録の parts.fld.sub）。
//     rng → 守備範囲（BP3 の最高速度）、thr → 内野の送球、hnd → 内野のハンドリング（捕球の確率）、ofa（外野の返球）→ 外野手の肩 arm（送球の速さ。仮に 1 対 1）。
//   ・cat（捕球）は、失策の倍率（bpmErr の T.cat）にもう入っている。posi は BABIP の補正としてミート換算に入っている。どちらもここでは足さない（二重にしない）。
//   ・送球×（x_arm）の thr−6 は失策の倍率（bpmErr）に入れているので、thr の Δ からは除く（二重にしない）。
//   ・グラブ（glove）は旧方式で「その野手の守備力 defOf＋7」（defOf＝0.7×fld＋0.3×arm）。いま守っている野手が持っていれば、その野手の fld と arm に＋7
//     （defOf がちょうど＋7）。旧方式は試合の初めの先発で数えたまま（交代で出た選手の分も残る）なので、交代のあとは旧方式とちがうことがある。
//   ・Δ は野手1人あたり BPM_K.lim.fld で切り、切ったら記録に残す。乱数は使わない。ゲームの状態を書きかえない（I の中の野手の能力の写しだけを変える）。
function bpmStarters(F, ctx) {
  const T = (F && F.T) || {}, pos = T.pos || {}, out = [];
  try { for (const id of (T.lineup || [])) { if (!pos[id]) continue; const p = ctx && ctx.P ? ctx.P(id) : null; if (p) out.push(p); } } catch (e) { }
  return { list: out, pos };
}
// abTeam の数の式（特殊能力・チーム特性の足し引きなし）。ensureAb は呼ばない（読むだけ）
function bpmTeamBase(starters, pos) {
  const FWx = typeof FW !== 'undefined' ? FW : {}, INF = typeof AB_INF !== 'undefined' ? AB_INF : {};
  let cw = 0, cs = 0, iw = 0, is = 0, ow = 0, os = 0, rw = 0, rs = 0, hw = 0, hs = 0, xa = 0;
  for (const p of starters) {
    const ps = pos[p.id], w = FWx[ps] || 0;
    cw += w; cs += w * (bpmAb(p, 'cat') + bpmAb(p, 'rng')) / 2;
    rw += w; rs += w * (bpmAb(p, 'rng') * 0.8 + bpmAb(p, 'jmp') * 0.2);
    if (INF[ps]) { iw += INF[ps]; is += INF[ps] * bpmAb(p, 'thr'); hw += INF[ps]; hs += INF[ps] * bpmAb(p, 'hnd'); }
    if (ps === 'OF') { ow++; os += bpmAb(p, 'ofa'); }
    if (bpmHas(p, 'x_arm')) xa++;
  }
  return { cat: cw ? cs / cw : 50, rng: rw ? rs / rw : 50, thr: iw ? is / iw : 50, ofa: ow ? os / ow : 50, hnd: hw ? hs / hw : 50, nXarm: xa };
}
function bpmFld(st, fielders) {
  const K = BPM_K, ctx = st.ctx || {}, F = st.F || {}, T = F.T || {}, S0 = bpmStarters(F, ctx);
  const base = bpmTeamBase(S0.list, S0.pos), ids = new Set(S0.list.map(p => String(p.id)));
  const d = { rng: bpmN(T.rng, base.rng) - base.rng, thr: bpmN(T.thr, base.thr) - base.thr + K.xArm * base.nXarm, ofa: bpmN(T.ofa, base.ofa) - base.ofa, hnd: bpmN(T.hnd, base.hnd) - base.hnd };
  for (const k of Object.keys(d)) if (Math.abs(d[k]) < 1e-9) d[k] = 0;
  // チームの値の差は、守備位置ごとに、いまその位置を守っている野手へ（旧方式のチームの値は試合の初めの先発で作ったまま、交代では変わらないので、
  // 交代で入った野手にも同じ差を入れる）。投手は、先発の打順に投手がいる（指名打者なし）ときだけ守備範囲の重みに入る（abTeam と同じ）
  const FWx = typeof FW !== 'undefined' ? FW : {}, INF = typeof AB_INF !== 'undefined' ? AB_INF : {}, OFp = { LF: 1, CF: 1, RF: 1 };
  const pIn = S0.list.some(p => S0.pos[p.id] === 'P');
  const add = {}, glove = [], sub = [];
  for (const ps of Object.keys(fielders || {})) {
    const f = fielders[ps]; if (!f || !f.id) continue;
    const lp = OFp[ps] ? 'OF' : ps, a = {}, inW = (FWx[lp] || 0) > 0 && (ps !== 'P' || pIn);
    if (inW && !ids.has(String(f.id))) sub.push(ps);
    if (d.rng && inW) a.rng = d.rng / 0.8;
    if (d.thr && INF[lp]) a.thr = d.thr;
    if (d.hnd && INF[lp]) a.hnd = d.hnd;
    if (d.ofa && lp === 'OF') a.arm = d.ofa;
    // グラブは選手1人の守備力の補正（旧方式：その選手の defOf＋7）なので、いま守っている選手が持っていれば入れる
    let p = null; try { p = ctx.P ? ctx.P(f.id) : null; } catch (e) { }
    if (p && inW && bpmHas(p, 'glove')) { a.fld = (a.fld || 0) + 7; a.arm = (a.arm || 0) + 7; glove.push(ps); }
    if (Object.keys(a).length) add[ps] = a;
  }
  return { d, base, add, glove, sub, nStart: S0.list.length };
}
function bpmFldInto(st, I, o) {
  try {
    const R = bpmFld(st, I.fielders), K = BPM_K, applied = {};
    for (const ps of Object.keys(R.add)) {
      const f = I.fielders[ps]; if (!f || !f.ab) continue; const a = R.add[ps], ab = Object.assign({}, f.ab), rec = {};
      for (const k of Object.keys(a)) { const v = bpmClip(o, 'fld.' + ps + '.' + k, a[k], K.lim.fld); ab[k] = bpmN(ab[k], 50) + v; rec[k] = +v.toFixed(3); }
      I.fielders[ps] = Object.assign({}, f, { ab }); applied[ps] = rec;
    }
    o.parts.fld = { d: { rng: +R.d.rng.toFixed(3), thr: +R.d.thr.toFixed(3), ofa: +R.d.ofa.toFixed(3), hnd: +R.d.hnd.toFixed(3) }, add: applied, glove: R.glove, sub: R.sub, nStart: R.nStart };
    if (R.d.rng || R.d.thr || R.d.ofa || R.d.hnd) BPM_S.fld = (BPM_S.fld || 0) + 1;
    if (R.glove.length) BPM_S.glove = (BPM_S.glove || 0) + 1;
  } catch (e) { o.why.push('守備の写像を作れない：' + String(e && e.message || e).slice(0, 80)); }
}
// 打球ごとの風をつけた球場の形（もとの形は変えない）
function bpmGeo(geo, o, phDeg) {
  if (!o || !o.carry) return geo;
  const W = bpmWindFor(o.carry, phDeg); o.wind = +W.w.toFixed(3);
  const base = geo.wind || [0, 0, 0], wind = [base[0] + W.vec[0], base[1] + W.vec[1], base[2]];
  return Object.assign({}, geo, { wind, rev: String(geo.rev) + '|bpm' + W.w.toFixed(3) });
}
function bpmSummary() { const K = bpmKWind(); return { model: BPM_VER.model, map: BPM_VER.map, n: BPM_S.n, clipped: BPM_S.clip, skipped: BPM_S.skip, fld: BPM_S.fld || 0, glove: BPM_S.glove || 0, windPerMeter: +(1 / K.k).toFixed(4), carryPerWind: +K.k.toFixed(3), windRef: K.ref, note: '写像の量は打球ごとの記録（getContactLog の map）にある。係数はすべて仮（P6 で校正）' }; }
const BPM_COVERAGE = Object.freeze([
  { k: 'con', t: '接触の質（ミート換算）：場面・特殊能力・リーグの環境でミートに足した分、BABIP の補正（特殊能力・チーム特性・試合采配・ボール・実在選手の史実の補正・投手の重さ・球威など）、1035 の配球の効果（打者の得意なコース・読み・狙い球・変化球対応）、1035 の打者の頭脳の底上げ（+0.002）', st: '写像（P4）' },
  { k: 'pow', t: '打球の速さ（パワー換算）：場面・特殊能力・リーグの環境・スイングスピードでパワーに足した分。P6.1（map 5）からは本塁打の倍率（特殊能力・チーム特性・試合采配・ボール・投手の球威と制球・左右・実在選手の補正・頭打ち）、打者の構え（強振・当てにいく）、1035 の接触の質の本塁打の経路、インプレーあたりの補正、ミートの漏れの差し引きも、ln(倍率)×powPerLn でここに入る', st: '写像（P4・P6.1）' },
  { k: 'carry', t: '飛び（風）：試合の風の設定（屋外の球場だけ）、ドームの空調。本塁打の倍率・構えは P6.1（map 5）でパワーの経路へ移した（map 4 までは仮想の風として飛びに入れていた）', st: '写像（P4・P6.1）' },
  { k: 'th', t: '打ち出しの角度：ゴロの割合の補正（特殊能力・試合采配・投手のノビ・犠飛の能力・進塁打の構え）', st: '写像（P4）' },
  { k: 'err', t: '失策：チームの捕球（cat）・送球×・エラー癖・球団の設備・球場の失策の補正・お笑い球団 → 普通に捕れる球の捕球の失敗と送球のずれの倍率', st: '写像（P4）' },
  { k: 'fld', t: '守備：チーム単位の守備の補正（レーザービーム・送球×以外の thr の補正・ほかの特殊能力・チーム特性のパッチが abTeam の rng・thr・ofa・hnd に足した分）→ 同じ重みの守備位置を、いま守っている野手の守備範囲・送球・ハンドリング・外野手の肩へ（旧方式のチームの値は試合の初めの先発のまま、交代では変わらないので、交代で入った野手にも入れる）。グラブ → いま守っている、グラブを持つ野手の fld と arm に＋7（旧方式の守備力 defOf＋7 と同じ。旧方式は試合の初めの先発で数えたまま）。cat は失策の倍率、posi はミート換算に入っているので足さない。送球×は失策の倍率で、守っている野手だけを数える（旧方式は指名打者の送球×もチームの送球に数えていた）', st: '写像（P4）' },
  { k: 'ifh', t: '内野安打の能力・内野安打の特殊能力（快足の内野安打・盗塁王）→ 打者走者の一塁への出だし（係数は仮）', st: '写像（P4・仮）' },
  { k: 'park', t: '球場の本塁打・安打の出やすさ（PARK_PF・左右の非対称）は写さない。物理では球場の形で決まる（二重に入れない）。ラッキーゾーンは形、ドームの空調は風', st: '仕様' },
  { k: 'native', t: '物理が自前で持つもの：素のミート・パワー・バットコントロール・弾道（角度・型）・引っぱり・投手のゴロ傾向・投球の位置・球の質・スイングの方針・守備シフト・野手の能力（守備・捕球・肩・送球・一歩目・打球判断・守備範囲・走力・投手と捕手の守備）・走者の足と走塁', st: '物理' },
  { k: 'xbh', t: '二塁打・三塁打の割合だけを決める能力（ギャップ・三塁打・二塁打の特殊能力・広角の二塁打・弾道の型の二塁打の補正）・球場の二塁打・三塁打の補正：物理では二塁打・三塁打は打球と野手と走者で決まる。P6 でも写していない（P6 の校正は二塁打・三塁打の全体の頻度だけを legacy と比べた）', st: '未対応（P6）' },
  { k: 'forced', t: '本塁打を直接決める番外の特殊能力（ど真ん中・芯を外しても被弾）・ソロ専：旧経路のまま（物理で決めなおさない）', st: '旧経路' },
  { k: 'posi', t: '守備側のポジショニング（posi）は、旧方式では BABIP の補正。物理では野手の初めの位置に入れていないので、BABIP の補正としてミート換算に入る（守備位置への接続は P6 でもしていない）', st: '一部' },
  { k: 'calib', t: '校正した係数：本塁打の倍率をパワーに直す換算 powPerLn（P6.1・37：物理の本塁打の反応から）、試合の風・空調の換算 carryPerLn（P6.1・9 m。P6 は 11 m・P4・P5 は 28.6 m）、ミートの漏れ conLeak（P6.1・物理の反応から）、上限 lim（P6.1：上限で切られる打席を減らす）。旧方式の式から写した値（校正していない）：qHr 1.40・pbipRef 0.74・pbipLo 0.12。そのほかの換算の式・内野安打の出だしなどは仮（旧方式の式からの換算で、物理の上での大きさは校正していない）。係数の台帳：tm_O53_99_zzzical.js（BP61_CAL）', st: '一部校正（P6.1）' },
]);
const BPM = Object.freeze({ VER: BPM_VER, K: BPM_K, COVERAGE: BPM_COVERAGE, map: bpmMap, errInto: bpmErrInto, fldInto: bpmFldInto, fld: bpmFld, teamBase: bpmTeamBase, geo: bpmGeo, quality: bpmQuality, hrNative: bpmHrNative, babNative: bpmBabNative, owa: bpmOwa, kWind: bpmKWind, windFor: bpmWindFor, summary: bpmSummary, reset: bpmReset });
try { if (typeof window !== 'undefined' && !window.__HEADLESS) window.__bpm = BPM; } catch (e) { }
