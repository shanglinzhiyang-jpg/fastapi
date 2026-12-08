// ===== BASEBALL PHYSICS 1.0 — P5（追加プレー：対応済みのルールを個別に解放する） =====
// 仕様書 61章 P5・14章（バント・盗塁）・41章（タッチアップ・帰塁 MUST）・43章（バント EXT）・44章（盗塁 EXT）・67章 BP-097/098。
// ・physics-v1 を選んだうえで、追加プレーを1つずつ選ぶ（extras）。既定はどれもオフ。legacy・shadow では選べない。
//   setPhysicsMode の args.extras（例：['bunt','doubleoff']）。セーブには physics-v1 で空でないときだけ N.bpExtras（名前の配列）が入る。
// ・extras がすべてオフなら、P4 の physics-v1 と結果・乱数がまったく同じ（解決の入力に何も足さない・乱数を余分に引かない）。
// ・doubleoff（41章）：空中で捕った打球で、タッチアップしない走者は捕った時点の位置から塁へもどる（tm_O53_99_zzzdplay.js の bp5Returns・bp5RetThrow）。
// ・bunt（43章）：1球の判定（ボール・ファウル・インプレー）は 1035 の leadAtBat のまま（読むだけ・変えない）。
//   インプレーになったバントだけ、simGameBody の3つのバントの分岐の前（patches_O53 の1か所）から bp5BuntCommit を呼び、
//   物理のバントの接触 → BP3.resolve（バントの守備位置・走者のスタート）→ 打席の終わりに一度だけ反映する。旧方式の成功率の抽選は通らない（二重判定の禁止）。
// ・盗塁・牽制・暴投・捕逸・挟殺・悪送球のスタンド入りは旧経路のまま（coverage に書く）。
// ・解決・反映に失敗したバントを旧判定に置きかえることはしない。エラー（BP3_COMMIT）で止める（P3-2 と同じ）。
// ・係数はすべて仮（P6 の校正は extras なしの physics-v1 だけ。extras の係数は校正していない）。
const BP5_VER = Object.freeze({ model: 'bp-1.0-p5', extras: 1 });
const BP5_EXTRAS = Object.freeze(['bunt', 'doubleoff']);
const BP5_LOG_MAX = 300;
function bp5AggNew() {
  return {
    bunt: { n: 0, byType: {}, kinds: {}, kindsByType: {}, legRef: {}, codes: {}, outs: 0, runs: 0, err: 0, errLast: '', noN: 0, noNKind: {}, gen: { n: 0, pop: 0, vSum: 0, phAbsSum: 0, distSum: 0, distN: 0 } },
    xp: { n: 0, cand: 0, throws: 0, outs: 0, wild: 0, bunt: 0 },
  };
}
const BP5_S = { cur: [], agg: bp5AggNew(), log: [], i: 0 };
function bp5Reset() { BP5_S.agg = bp5AggNew(); BP5_S.log = []; BP5_S.i = 0; }
const bp5Inc = (o, k, d) => { o[k] = (o[k] || 0) + (d == null ? 1 : d); };
// ---- extras の読み書き（N はセーブのデータ） ----
function bp5ExtrasOf(N) { return N && Array.isArray(N.bpExtras) ? N.bpExtras.map(String) : []; }
// セーブの extras が正しいか（知らない名前・physics-v1 でないのに入っている）。正しければ ''
function bp5Check(N) {
  const x = bp5ExtrasOf(N); if (!x.length) return '';
  const bad = x.filter(k => !BP5_EXTRAS.includes(k)); if (bad.length) return `知らない追加プレー「${bad.join('・')}」（この版では ${BP5_EXTRAS.join('・')}）。黙って外さずに止める。setPhysicsMode で extras を選びなおす`;
  if (N.bpMode !== 'physics-v1') return `追加プレー（extras）は physics-v1 のときだけ（いまのモード ${N.bpMode == null ? 'legacy' : N.bpMode}）`;
  return '';
}
function bp5Sync(N) { BP5_S.cur = N && N.bpMode === 'physics-v1' && !bp5Check(N) ? bp5ExtrasOf(N) : []; return BP5_S.cur.slice(); }
// extras を選ぶ（bp2SetMode から呼ばれる）。ex===undefined なら、physics-v1 のままのときは変えない・physics-v1 でなくなるときは消す
function bp5Set(N, mode, ex) {
  const before = bp5ExtrasOf(N).slice().sort().join(',');
  if (ex === undefined) { if (mode !== 'physics-v1') delete N.bpExtras; }
  else {
    const a = Array.isArray(ex) ? ex.map(String) : typeof ex === 'string' && ex ? ex.split(',').map(s => s.trim()).filter(Boolean) : null;
    if (!a) return { ok: false, err: 'extras は名前の配列（例：["bunt","doubleoff"]）' };
    const bad = a.filter(k => !BP5_EXTRAS.includes(k)); if (bad.length) return { ok: false, err: `知らない追加プレー「${bad.join('・')}」。${BP5_EXTRAS.join('・')} のどれか` };
    if (a.length && mode !== 'physics-v1') return { ok: false, err: '追加プレー（extras）は physics-v1 のときだけ選べる' };
    const u = BP5_EXTRAS.filter(k => a.includes(k)); // 決まった順・重複なし
    if (u.length) N.bpExtras = u; else delete N.bpExtras;
  }
  const after = bp5ExtrasOf(N).slice().sort().join(',');
  return { ok: true, extras: bp5ExtrasOf(N), changed: before !== after };
}
// 普通のインプレーの打球の解決に入れる追加プレー（physics-v1 で doubleoff のときだけ。なければ null＝P4 と同じ）
function bp5Xp(N) { if (!N || N.bpMode !== 'physics-v1') return null; const x = bp5ExtrasOf(N); return x.includes('doubleoff') ? { doubleoff: true } : null; }
// バントを物理で決めるか（patch から呼ばれる）。physics-v1 で extras に bunt があるとき true。版やセーブの extras がおかしいときは黙って旧経路にせずエラー
function bp5BuntOn(ctx) {
  const N = ctx && ctx.N;
  if (!N) { if (BP5_S.cur.includes('bunt')) { let kd = ''; try { const c = typeof TM_CUR !== 'undefined' ? TM_CUR : null; kd = c && c.kind ? String(c.kind) : ctx && ctx.kind ? String(ctx.kind) : 'N なし'; } catch (e) { kd = '?'; } BP5_S.agg.bunt.noN++; bp5Inc(BP5_S.agg.bunt.noNKind, kd); } return false; }
  if (N.bpMode !== 'physics-v1') return false;
  const x = bp5ExtrasOf(N); if (!x.includes('bunt')) return false;
  if (typeof BP4_VER === 'undefined' || N.bpModeVer !== BP4_VER.model) throw bp4Err(`このセーブの physics-v1 の版（${N.bpModeVer}）は今の版（${typeof BP4_VER !== 'undefined' ? BP4_VER.model : '?'}）とちがう。黙って今の版で進めない`);
  const ce = bp5Check(N); if (ce) throw bp4Err(ce);
  return true;
}
// ---- バントの接触（打者の側の項：bnt・bunter・x_bunt と、投球のコース・速さ。旧方式の送りバント・セーフティ・スクイズの式で打者の側にあった項） ----
// 守備の側の項（投手の pfd・チームの bfd・F.shift の bunt／in）は、野手の位置・反応へ（tm_O53_99_zzzdplay.js の bp5BuntAlign・bp5BuntKin）。
const BP5_KG = Object.freeze({
  v0: { sac: 9.0, safety: 10.0, squeeze: 9.5 }, // 転がす球の速さの中心（m/s）。良いバントは本塁から 9〜15 m で止まる
  sdV0: 2.4, sdVk: 0.7, vLo: 4, vHi: 18,       // 速さのずれ（上手なほど小さい）
  th0: -12, sdTh: 5, thLo: -35, thHi: 4,        // 打ち出しの角度（ゴロ）
  aim: 24, aimSafety: 27, sdPh0: 8, sdPhK: 2.5, phLim: 38, // ねらう方向（ライン寄り。一塁側が正）・ずれ。フェアの中に収める（±45° がファウルライン）
  pop0: 0.07, popK: 0.04, popOZ: 0.06, popLo: 0.02, popHi: 0.3, // 小飛球の割合
  bunter: 0.25, xBunt: 0.5, oz: 0.3, vel: 0.01, pout: 0.6,       // 上手さの項：特殊能力（バント職人＋・バント×−）・ボール球（コース外）・球速 1 km/h（140 より速いと−）・ピッチアウト
});
function bp5Norm(r) { let u = r(); if (u < 1e-12) u = 1e-12; const v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function bp5BuntGen(st, type, pq, pout, rnd) {
  const K = BP5_KG, b = st.b || {}, side = st.side === 'L' ? 'L' : 'R', bs = st.bases || [];
  const ab = k => { try { return typeof abv === 'function' ? Number(abv(b, k)) || 50 : Number(b[k]) || 50; } catch (e) { return 50; } };
  const has = k => { try { return typeof hasT === 'function' ? !!hasT(b, k) : false; } catch (e) { return false; } };
  const z = Array.isArray(pq) ? Number(pq[1]) : NaN, vel = Array.isArray(pq) ? Number(pq[2]) : NaN, oz = Number.isFinite(z) && z >= 9;
  const parts = { bnt: (ab('bnt') - 50) / 50, bunter: has('bunter') ? K.bunter : 0, xBunt: has('x_bunt') ? -K.xBunt : 0, oz: oz ? -K.oz : 0, vel: Number.isFinite(vel) ? -K.vel * (vel - 140) : 0, pout: pout ? -K.pout : 0 };
  const s = parts.bnt + parts.bunter + parts.xBunt + parts.oz + parts.vel + parts.pout;
  // 乱数はいつも同じ数だけ同じ順で引く（小飛球かどうか・速さ・角度・方向・小飛球の高さ・符号）
  const uPop = rnd(), nV = bp5Norm(rnd), nTh = bp5Norm(rnd), nPh = bp5Norm(rnd), uHi = rnd(), uSg = rnd();
  const pPop = bp2Clamp(K.pop0 - K.popK * s + (oz ? K.popOZ : 0), K.popLo, K.popHi), pop = uPop < pPop;
  const aim = type === 'safety' ? (side === 'L' ? K.aimSafety : -K.aimSafety) : type === 'squeeze' ? (uSg < 0.5 ? K.aim : -K.aim) : (bs[1] ? -K.aim : K.aim); // 送りバント：二塁に走者がいれば三塁側（三塁手に捕らせる）、一塁だけなら一塁側
  const sdPh = bp2Clamp(K.sdPh0 - K.sdPhK * s, 4, 14);
  let v, th, ph, back;
  if (pop) { v = 8 + 5 * uHi; th = 35 + 25 * uHi; ph = bp2Clamp(aim * 0.5 + nPh * 12, -K.phLim, K.phLim); back = 1500; }
  else { v = bp2Clamp((K.v0[type] || K.v0.sac) + nV * bp2Clamp(K.sdV0 - K.sdVk * s, 1.2, 4), K.vLo, K.vHi); th = bp2Clamp(K.th0 + nTh * K.sdTh, K.thLo, K.thHi); ph = bp2Clamp(aim + nPh * sdPh, -K.phLim, K.phLim); back = -300; }
  return { v, th, ph, back, side: 0, vKmh: v * 3.6, type: pop ? 'BPU' : 'BGB', pop, skill: +s.toFixed(3), pPop: +pPop.toFixed(3), parts, aim };
}
// ---- くらべるためだけ：旧方式の式で、同じ場面のバントが「成功」する確率（結果には使わない。summary の legacyExpected） ----
// 送りバント：犠打になる確率。スクイズ：三塁走者が生還する確率。セーフティ：バント安打になる確率（旧方式の3つの分岐の式のまま）
function bp5LegacyP(type, b, p, F, bases, bc2o, pout, ctx) {
  const ctxP5 = id => ctx && typeof ctx.P === 'function' ? ctx.P(id) : null;
  const ab = (q, k) => { try { return typeof abv === 'function' ? Number(abv(q, k)) || 50 : 50; } catch (e) { return 50; } }, has = (q, k) => { try { return typeof hasT === 'function' && !!hasT(q, k); } catch (e) { return false; } };
  const n = (x, d) => { const v = Number(x); return Number.isFinite(v) ? v : d; }, bfd = n(F.T && F.T.bfd, 50), sh = String(F.shift || '');
  if (type === 'squeeze') { let r3 = null; try { r3 = bases[2] && typeof ctxP5 === 'function' ? ctxP5(bases[2].id) : null; } catch (e) { } return bp2Clamp(0.5 + 0.22 * (ab(b, 'bnt') - 50) / 50 + (has(b, 'bunter') ? 0.1 : 0) + 0.1 * (n(r3 && r3.spd, 50) - 50) / 50 - 0.15 * (ab(p, 'pfd') - 50) / 50 - 0.1 * (bfd - 50) / 50 - (sh === 'bunt' ? 0.18 : 0) - (sh === 'in' ? 0.06 : 0) - (pout ? 0.3 : 0), 0.12, 0.85); }
  if (type === 'safety') return bp2Clamp(0.24 + (bc2o ? 0.04 : 0) + 0.12 * (n(b.spd, 50) - 50) / 50 + 0.1 * (ab(b, 'bnt') - 50) / 50 - 0.1 * (ab(p, 'pfd') - 50) / 50 - 0.08 * (bfd - 50) / 50 - (sh === 'bunt' ? 0.1 : 0) - (sh === 'in' ? 0.06 : 0), 0.06, 0.5);
  return bp2Clamp(0.82 + 0.2 * (ab(b, 'bnt') - 50) / 50 + (has(b, 'bunter') ? 0.12 : 0) - (has(b, 'x_bunt') ? 0.25 : 0) - 0.24 * (ab(p, 'pfd') - 50) / 50 - 0.16 * (bfd - 50) / 50 - (sh === 'bunt' ? 0.22 : 0), 0.3, 0.98);
}
// ---- インプレーになったバントを解決して、打席の終わりに一度だけ反映する ----
// o：{ ctx, g, F, Bt, b, p, bid, L, PL, bases, runner, inn, bottom, res0, getOuts, setOuts, scoreRun, bl, type, bc2o, pout, pq }（関数はすべて試合の中のもの）
// 戻り値：{ code（結果の文字）, c（結果のコード：SH・1B・GO・FO・LO・ROE）, kind, spl（得点の場面の [文字, 種類] か null）, rbi }
function bp5BuntCommit(o) {
  const ctx = o.ctx, F = o.F, Bt = o.Bt, b = o.b, p = o.p, N = ctx && ctx.N, S = (ctx && ctx.S) || (N && N.S), g = o.g || {}, type = o.type === 'squeeze' || o.type === 'safety' ? o.type : 'sac';
  const A = BP5_S.agg.bunt, outs0 = o.getOuts();
  try {
    const side = typeof leadSide === 'function' ? leadSide(b, p) : (b.bt === 'L' ? 'L' : 'R');
    const st = { g, ctx, F, Bt, b, p, bases: o.bases, outs: outs0, inn: o.inn, bottom: o.bottom, cid: o.runner && o.runner.cid, side };
    const key = [bp2Num(g.seed, 0), o.bottom ? 1 : 0, bp2Num(o.inn, 0), bp2Num(F.pc, 0), String(b.id || ''), String(p.id || '')];
    const gen = bp5BuntGen(st, type, o.pq, o.pout, BP.rng(key.concat(['bunt']), 'contact'));
    const home = o.bottom ? Bt : F, homeId = home && home.T && home.T.id || '', park = bp2Park(N, homeId, S);
    const I = BP3.inputFromState(st, gen, { shift: String(F.shift || '') }, park.geo); I.key = key.concat(['bunt', 'play']);
    const mo = { parts: {}, why: [], clip: {} }; // 守備の側：失策の倍率・守備の写像（P4 と同じ関数。乱数なし。打球の写像＝打者の側の P4 の写像はバントには入れない）
    if (typeof BPM !== 'undefined' && !(typeof BPM_S !== 'undefined' && BPM_S.off)) { BPM.errInto({ ctx, F, inn: o.inn }, I, mo); if (BPM.fldInto) BPM.fldInto({ ctx, F, inn: o.inn }, I, mo); }
    let pfd = 50; try { pfd = typeof abv === 'function' ? Number(abv(p, 'pfd')) || 50 : 50; } catch (e) { }
    I.bunt = { type, shift: String(F.shift || ''), bfd: bp2Num(F.T && F.T.bfd, 50), pfd };
    bp4Hit('contact');
    const res = BP3.resolve(I);
    bp4Hit('resolve');
    if (!res.ok) throw bp4Err('バントの解決の失敗：' + res.err);
    if (res.code === 'FOUL' || res.code === 'HR' || res.flags.grd) throw bp4Err(`バントの打球が ${res.code}${res.flags.grd ? '（エンタイトル）' : ''} になった（バントの接触の生成の範囲の誤り。インプレーのバントはフェアの中で止まるはず）`);
    let pLeg = null; try { pLeg = bp5LegacyP(type, b, p, F, o.bases, o.bc2o, o.pout, ctx); } catch (e) { pLeg = null; } // 反映の前の場面で（くらべるためだけ）
    const z = bp5Apply(o, res, type, outs0);
    // 集計・記録（メモリだけ）
    A.n++; bp5Inc(A.byType, type); bp5Inc(A.kinds, z.kind); bp5Inc(A.kindsByType[type] || (A.kindsByType[type] = {}), z.kind);
    if (pLeg != null) { const R = A.legRef[type] || (A.legRef[type] = { n: 0, pSum: 0, phys: 0 }); R.n++; R.pSum += pLeg; if (type === 'sac' ? z.c === 'SH' : type === 'squeeze' ? z.r3in : z.kind === 'hit') R.phys++; } bp5Inc(A.codes, res.code); A.outs += res.outsAdded; A.runs += res.runs.length;
    const G = A.gen; G.n++; if (gen.pop) G.pop++; G.vSum += gen.v; G.phAbsSum += Math.abs(gen.ph); const sm = res.batted || {}; if (sm.stop && Number.isFinite(sm.stop.x)) { G.distSum += Math.hypot(sm.stop.x, sm.stop.y); G.distN++; }
    if (res.log && res.log.returns) BP5_S.agg.xp.bunt++;
    BP5_S.log.push({ i: BP5_S.i++, key, type, kind: z.kind, code: z.code, c: z.c, res: res.code, outs0, outs: res.outs.map(x => ({ who: x.who, base: x.base, how: x.how })), runs: res.runs.map(x => x.who), bases: res.basesWho, prim: res.primary && res.primary.pos, pick: res.log && res.log.decision ? res.log.decision.pick : null, returns: res.log && res.log.returns || null, gen: { v: +gen.v.toFixed(2), th: +gen.th.toFixed(1), ph: +gen.ph.toFixed(1), pop: gen.pop, skill: gen.skill, pPop: gen.pPop }, stop: sm.stop ? [+sm.stop.x.toFixed(1), +sm.stop.y.toFixed(1)] : null, E: res.credits.E, inn: o.inn, half: o.bottom ? '裏' : '表', bat: String(b.id || ''), pit: String(p.id || ''), map: mo.parts });
    if (BP5_S.log.length > BP5_LOG_MAX) BP5_S.log.splice(0, BP5_S.log.length - BP5_LOG_MAX);
    return z;
  } catch (e) { A.err++; A.errLast = String(e && e.message || e).slice(0, 200); if (e && e.code === 'BP3_COMMIT') throw e; throw bp4Err('バントの物理の失敗：' + A.errLast); }
}
// 反映（bp3Apply と同じ確かめ・同じ順。ちがうのは記録の規則（9.08(a) 犠打）と結果の文字）
function bp5Apply(o, res, type, outs0) {
  // ---- 確かめる（ここまでは何も書きかえない） ----
  if (outs0 !== res.outs0) throw bp4Err(`アウトの数が解決のときとちがう（解決 ${res.outs0}・いま ${outs0}）`);
  const b0 = o.bases.slice(0, 3), map = { B: o.runner, R1: b0[0] || null, R2: b0[1] || null, R3: b0[2] || null };
  for (let i = 0; i < 3; i++) { const now = b0[i] ? String(b0[i].id) : null, was = res.inRunners[i]; if (now !== was) throw bp4Err(`${i + 1}塁の走者が解決のときとちがう（解決 ${was}・いま ${now}）`); }
  if (String(o.bid) !== res.batterId) throw bp4Err(`打者が解決のときとちがう（解決 ${res.batterId}・いま ${o.bid}）`);
  const seen = {}, use = (w, how) => { if (!map[w]) throw bp4Err(`いない走者（${w}）が${how}に出てくる`); seen[w] = (seen[w] || 0) + 1; };
  for (const x of res.outs) use(x.who, 'アウト'); for (const x of res.runs) use(x.who, '生還');
  const over = outs0 + res.outsAdded >= 3;
  if (res.outsAdded !== res.outs.length || outs0 + res.outsAdded > 3) throw bp4Err(`アウトの数がおかしい（${outs0}＋${res.outsAdded}）`);
  if (!over) res.basesWho.forEach(w => { if (w) use(w, '塁'); });
  for (const w of Object.keys(map)) { if (!map[w]) continue; const n = seen[w] || 0; if (n > 1 || (!over && n !== 1)) throw bp4Err(`走者 ${w} の行き先が${n}つ（アウト・生還・塁のどれか1つのはず）`); }
  // ---- 記録の規則（9.08(a)）：結果を知ったあとで決めるのは記録の分類だけ（プレーの中身は解決のまま） ----
  const outW = w => res.outs.some(x => x.who === w), fin = w => res.runs.some(x => x.who === w) ? 4 : over ? 0 : (res.basesWho.indexOf(w) + 1);
  const bOut = outW('B'), othersOut = res.outs.filter(x => x.who !== 'B').length, err = !!res.flags.err;
  const adv = ['R1', 'R2', 'R3'].some((w, i) => map[w] && !outW(w) && fin(w) > i + 1);
  const pick = res.log && res.log.decision ? res.log.decision.pick : null, threwLead = pick != null && pick !== 1 && !res.flags.noThrow;
  const sacOK = type !== 'safety' && outs0 < 2 && adv && !othersOut; // バントヒットねらい（セーフティ）は犠打にしない（旧方式のセーフティも打数）
  const pop = res.code === 'FO' || res.code === 'LO';
  let kind;
  if (pop) kind = 'pop';                       // 小飛球・ライナー：打数（犠打にしない）
  else if (bOut && sacOK) kind = 'sh';         // 打者が一塁でアウト・走者が進んだ → 犠打
  else if (bOut) kind = 'out';                 // 打者アウト（2アウト・走者が進まない・併殺）→ 打数
  else if (othersOut) kind = 'fc';             // 先の走者がアウト → 野選（打数）
  else if (err) kind = sacOK ? 'sh_e' : 'roe'; // 失策がなければ打者がアウトだった犠打 → 犠打（＋失策）。ちがえば失策で出塁
  else if (threwLead && sacOK) kind = 'sh_fc'; // 先の走者をアウトにしようとして失敗・打者も生きた（失策なし）→ 犠打
  else kind = 'hit';                           // バント安打
  bp4Hit('commit');
  // ---- 反映 ----
  const L = o.L, PL = o.PL, F = o.F, Bt = o.Bt, sh = kind === 'sh' || kind === 'sh_e' || kind === 'sh_fc', hit = kind === 'hit';
  if (sh) L.sh++; else L.ab++;
  if (hit) { L.h++; PL.h++; Bt.hits++; if (res.code === '2B') L.d++; else if (res.code === '3B') L.t++; if (res.code === '1B' && res.flags.inf) L.ifh++; }
  if (kind === 'out' && res.outsAdded >= 2) L.dp++; // バントの併殺打
  const nE = res.credits.E.length; if (nE) F.err = (Number(F.err) || 0) + nE;
  if (kind === 'roe' || kind === 'sh_e') { o.runner.er = false; F.tmEO = (Number(F.tmEO) || 0) + 1; }
  const rbi0 = o.bl(o.bid).rbi;
  const evs = [].concat(res.outs.map(x => ({ t: x.t, k: 0, x })), res.runs.map(x => ({ t: x.t, k: 1, x }))).sort((a, b) => a.t - b.t || a.k - b.k);
  let outs = outs0; const at = obj => o.bases.indexOf(obj);
  for (const e of evs) {
    const w = e.x.who, obj = map[w], i = at(obj);
    if (e.k === 0) { outs++; o.setOuts(outs); PL.outs++; if (i >= 0) o.bases[i] = null; if (w !== 'B' && (hit || e.x.how === 'tag')) o.bl(obj.id).oob++; }
    else { if (i >= 0) o.bases[i] = null; o.scoreRun(Bt, F, obj, e.x.rbi ? o.bid : null); }
  }
  if (outs < 3) for (let i = 0; i < 3; i++) { const w = res.basesWho[i]; o.bases[i] = w ? map[w] : null; }
  // 結果の文字（処理した野手から。抽選しない）
  const pos = res.primary && res.primary.pos || '', ps = BP4_PS[pos] || '', two = res.outsAdded >= 2, eps = BP4_PS[res.credits.E[0]] || ps;
  let code, c;
  if (kind === 'pop') { code = ps + (res.code === 'LO' ? '直' : '飛') + (two ? '併' : ''); c = res.code; }
  else if (kind === 'sh') { code = ps + '犠打'; c = 'SH'; }
  else if (kind === 'sh_e') { code = ps + '犠打' + eps + '失'; c = 'SH'; }
  else if (kind === 'sh_fc') { code = ps + '犠打野選'; c = 'SH'; }
  else if (kind === 'out') { code = ps + (two ? '併' : 'ゴロ'); c = 'GO'; }
  else if (kind === 'fc') { code = ps + '野選'; c = 'GO'; }
  else if (kind === 'roe') { code = eps + '失'; c = 'ROE'; }
  else { code = ps + (res.code === '2B' ? '2' : res.code === '3B' ? '3' : '安'); c = res.code; } // 処理した野手（内野安打は内野手、抜けた球は外野手）
  const runs = res.runs.length, r3in = res.runs.some(x => x.who === 'R3');
  const spl = !runs ? null : type === 'squeeze' && r3in ? ['スクイズ', 'SQ'] : type === 'safety' && hit ? ['セーフティバント', 'SB'] : [code, c];
  bp4Fd(o.ctx, F, res, hit ? res.code : (kind === 'roe' || kind === 'sh_e') ? 'ROE' : pop ? res.code : 'GO');
  return { code, c, kind, spl, rbi: o.bl(o.bid).rbi - rbi0, outs, r3in };
}
// 普通のインプレーの打球で、帰塁（doubleoff）を入れた解決の数え（bp2Record から。メモリだけ）
function bp5CountXp(res) {
  const X = BP5_S.agg.xp; X.n++; if (!res || !res.log) return;
  if (res.log.returns) X.cand++;
  if (res.log.retThrow) { X.throws++; if (res.outs.some(x => x.how === 'retouch')) X.outs++; else if (res.flags.throwErr) X.wild++; }
}
function bp5Summary() {
  const B = BP5_S.agg.bunt, G = B.gen, X = BP5_S.agg.xp, r = (a, b) => b ? +(a / b).toFixed(4) : null;
  return { model: BP5_VER.model, extras: BP5_S.cur.slice(), names: BP5_EXTRAS.slice(),
    bunt: { n: B.n, byType: B.byType, kinds: B.kinds, kindsByType: B.kindsByType, codes: B.codes,
      legacyExpected: Object.fromEntries(Object.keys(B.legRef).map(k => { const R = B.legRef[k]; return [k, { n: R.n, legacyP: r(R.pSum, R.n), physicsRate: r(R.phys, R.n), what: k === 'sac' ? '犠打になった割合' : k === 'squeeze' ? '三塁走者が生還した割合' : 'バント安打になった割合' }]; })), legacyNote: 'legacyP は、物理で決めた同じ場面のバントに旧方式の式をあてはめた成功の確率の平均（くらべるためだけ。結果には使わない）', outs: B.outs, runs: B.runs, errors: B.err, errLast: B.errLast, legacyRoute: { n: B.noN, byKind: B.noNKind }, gen: { n: G.n, popRate: r(G.pop, G.n), vMean: r(G.vSum, G.n), phAbsMean: r(G.phAbsSum, G.n), stopDistMean: r(G.distSum, G.distN) } },
    doubleoff: { n: X.n, plays: X.cand, throws: X.throws, outs: X.outs, wild: X.wild, buntPlays: X.bunt },
    note: 'P5 の追加プレー（physics-v1 で選んだものだけ）。bunt：インプレーになったバントを物理で決めた数（kinds：sh＝犠打・sh_e＝失策がなければアウトの犠打・sh_fc＝先の走者へ投げて失敗の犠打・hit＝バント安打・fc＝野選・out＝打者アウト・pop＝小飛球・roe＝失策）。doubleoff：帰塁を入れて解いた打球の数・帰塁の候補があった数・帰塁の送球・アウト（係数はすべて仮。P6 で校正）' };
}
function bp5Log(o) { const a = o || {}, lim = Math.max(1, Math.min(1000, Math.floor(Number(a.limit) || 50))), off = Math.max(0, Math.floor(Number(a.offset) || 0)); let L = BP5_S.log; if (a.type) L = L.filter(x => x.type === String(a.type)); if (a.kind) L = L.filter(x => x.kind === String(a.kind)); return { total: L.length, offset: off, items: L.slice(off, off + lim) }; }
function bp5Mark() { return JSON.stringify({ agg: BP5_S.agg, i: BP5_S.i }); }
function bp5Rollback(m) { if (!m) { bp5Reset(); return true; } const x = JSON.parse(m); BP5_S.agg = x.agg; BP5_S.log = BP5_S.log.filter(r => r.i < x.i); BP5_S.i = x.i; return true; }
const BP5_COVERAGE = Object.freeze([
  { k: 'optin', t: '追加プレー（extras）は physics-v1 を選んだうえで1つずつ選ぶ（setPhysicsMode の args.extras）。既定はどれもオフ。すべてオフなら P4 の physics-v1 と結果・乱数がまったく同じ。legacy・shadow では選べない（断る）。セーブには空でないときだけ N.bpExtras', st: '仕様' },
  { k: 'doubleoff', t: '41章：空中で捕った打球（2アウト未満）で、タッチアップしない走者は捕った時点の位置（ライナーは接触の時点のリードの位置、エンドランの一塁走者は走っている位置、深い飛球の一・二塁走者はハーフウェイ）から塁へもどる。守備は、タッチアップの走者への送球と、もどる走者への送球（塁に触れればアウト＝how:retouch。時刻のプレーなので、その前の得点は有効）のうち、見込みの大きいほうへ1回だけ投げる。悪送球なら走者はみな1つ進む（打点にしない）。2アウトは帰塁なし。帰塁のアウトを走塁死には数えない', st: '物理（P5・選んだときだけ）' },
  { k: 'bunt', t: '43章：送りバント・セーフティ・スクイズ。1球の判定（ボール・ファウル・インプレー）は 1035 のまま。インプレーになったバントの転がり（速さ・角度・方向・小飛球）は打者の bnt・バント職人・バント×・投球のコース（ボール球）・球速・ピッチアウトから（仮）。守る側の投手の pfd・チームの bfd・バントシフト・前進守備は野手の位置と反応へ。送りバントでは一塁手・三塁手が前に出て、一塁は二塁手・三塁は遊撃手が入る（BP-097：同じ野手が捕球と塁のカバーを兼ねない）。走者：送りバントは転がったのを見てから、スクイズの三塁走者は投球と同時、セーフティは打者の出だしが早い', st: '物理（P5・選んだときだけ）' },
  { k: 'buntScore', t: '記録（9.08(a)）：2アウト未満で走者が進み打者が一塁でアウト → 犠打（打数にしない）。失策がなければ打者がアウトだった → 犠打＋失策。先の走者へ投げて失敗・打者も生きた（失策なし）→ 犠打。先の走者がアウト → 野選（打数）。小飛球・ライナー → 飛球・ライナーのアウト（打数）。打者が生き走者も進んだ（先の走者への送球なし・失策なし）→ バント安打。セーフティ（バントヒットねらい）は犠打にしない（旧方式と同じ）', st: '仕様' },
  { k: 'buntNoContact', t: 'BP-098：スクイズ（とすべてのバント）のボール・ファウル（2ストライクのファウルは三振）は 1035 の1球の判定のまま（物理は通らない。1035 のバントには空振り・三塁走者の挟殺の分岐はない）。物理が決めるのはインプレーになったバントだけ', st: '仕様' },
  { k: 'buntStats', t: 'バントの打席は、旧方式のバントの分岐と同じ数え方（打席・打数または犠打・安打・内野安打・併殺打・得点・打点・失策・守備の刺殺補殺・得点の場面）。打球の種類（ゴロ・フライ・ライナー）・得点圏・RE24・WPA は、旧方式のバントの分岐も数えていないので数えない（前からの扱い）。ビデオ判定（旧方式のスクイズの本塁のアウトだけにあった）は物理のバントでは行わない', st: '一部' },
  { k: 'legacy', t: '盗塁（44章 EXT・今回は対象外）・重盗・牽制・捕手の牽制・暴投・捕逸・挟殺・悪送球のスタンド入り・ボーク・打撃妨害は旧経路のまま。ゲームのデータ（N）を持たない試合のバントも旧経路（数は bunt.legacyRoute）', st: '旧経路' },
  { k: 'calib', t: '係数（バントの転がり・野手の前進・走者のスタート・帰塁の反応）はすべて仮。犠打の成功率・バント安打の数は旧方式・実際の NPB とずれる。P6 の校正は extras なしの physics-v1 だけで、extras の係数は校正していない（P6 の守備の係数の変更は extras のプレーにも効く）', st: '仮' },
]);
const BP5 = Object.freeze({ VER: BP5_VER, EXTRAS: BP5_EXTRAS, COVERAGE: BP5_COVERAGE, K: BP5_KG, extrasOf: bp5ExtrasOf, check: bp5Check, sync: bp5Sync, set: bp5Set, xp: bp5Xp, buntOn: bp5BuntOn, buntGen: bp5BuntGen, summary: bp5Summary, log: bp5Log, reset: bp5Reset, mark: bp5Mark, rollback: bp5Rollback });
try { if (typeof window !== 'undefined' && !window.__HEADLESS) window.__bp5 = BP5; } catch (e) { }
