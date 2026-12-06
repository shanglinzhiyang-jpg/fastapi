// ===== BASEBALL PHYSICS 1.0 — P3-2（physics-v1）：1つのプレーの結果を、打席の終わりに一度だけ試合へ反映する =====
// 仕様書 02章（resolveContact／applyResolution・二重判定の禁止）・40章（トランザクション境界・障害注入）・61章（P3：単一コミット。最初の公開は opt-in）。
// ・physics-v1 を選んだときだけ動く。既定は legacy で、旧セーブも legacy のまま（モードの項目がないセーブは legacy）。
// ・一球の結果（leadResponse）がインプレーのとき、P2 の打球の生成と P3-1 の解決（BP3.resolve）で結果を決めなおす。
//   旧判定の結果（安打・凡打・本塁打）は見ない（記録して比べるだけ）。結果を先に決めて物理をあとから合わせることはしない。
//   ・物理でファウル → その球はファウル（カウントの処理は、もとの一球の流れのまま）。
//   ・物理でフェア → 結果のコード（1B・2B・3B・HR・GO・FO・LO・ROE。FC は外への互換で GO）と解決の全体（r.bp3）を一球の結果につける。
// ・打席の終わり（simGameBody の結果の分岐。ソースの変更は patches_O53 の2か所だけ）で bp3Apply が、アウト・走者・得点・打者と投手の成績・守備の記録を一度に反映する。
//   旧判定の分岐（安打・併殺・進塁・本塁返球の抽選、守備の担当の抽選 fdEv）は通らない（二重判定の禁止）。
//   反映の前に、解決のときの状態（アウトの数・塁の走者・打者）といまの状態が同じか、走者がちょうど1回ずつ（アウト・生還・塁のどれか）に出てくるかを確かめ、
//   1つでも合わなければ何も書きかえずにエラーで止める（途中まで書いて止まることがない）。
// ・対象外と先に決めたプレー（バント・スクイズ・セーフティバント・ソロ専の投手・従来の打席判定・盗塁・暴投など）は旧経路のまま（coverage に書く）。
// ・解決に失敗したプレーを、旧判定の結果に置きかえて試合を続けることはしない（異常を隠さない）。はっきりしたエラー（BP3_COMMIT）で止める。
//   ヘッドレスの書きこみの命令は、エラーのとき命令の前の状態にもどる（もとからの仕組み）。
// ・乱数：物理は物理専用の流れ（BP.rng。材料は試合の種・表裏・回・投球数・打者・投手）。ゲームの乱数は、旧経路の一球の計算が引く分だけ引く。
//   物理の経路ではアウト・進塁・守備の担当の抽選をしないので、そのあとのゲームの乱数の並びは legacy とちがう（physics-v1 の結果は legacy と一致しないのが前提）。
// P4：能力・特殊能力・球場・配球の写像（tm_O53_99_zzzgmap.js）が入ったので、モデルの版を上げる（P3-2 の physics-v1 のセーブは、黙って今の版で進めずエラーで止まる。選びなおすと今の版）
const BP4_VER = Object.freeze({ model: 'bp-1.1', schema: 1 }); // P6.1：打球の生成（G3）・写像（map 4）・係数を変えたので版を上げた。P6（bp-1.0-p6）・P4・P5（bp-1.0-p4）の physics-v1 のセーブは黙って新しい版で進めず、エラーで止まる（選びなおすと今の版）
const BP4_CODES = Object.freeze(['1B', '2B', '3B', 'HR', 'GO', 'FO', 'LO', 'ROE']);
const BP4_PS = Object.freeze({ P: '投', C: '捕', '1B': '一', '2B': '二', '3B': '三', SS: '遊', LF: '左', CF: '中', RF: '右' });
const BP4_OF = Object.freeze({ LF: 1, CF: 1, RF: 1 });
const BP4_S = { n: 0, foul: 0, apply: 0, skip: 0, skipWhy: {}, codes: {}, err: 0, errLast: '', inject: null, noN: 0, noNKind: {} };
function bp4Reset() { BP4_S.n = 0; BP4_S.foul = 0; BP4_S.apply = 0; BP4_S.skip = 0; BP4_S.skipWhy = {}; BP4_S.codes = {}; BP4_S.err = 0; BP4_S.errLast = ''; BP4_S.noN = 0; BP4_S.noNKind = {}; }
const bp4Inc = (o, k) => { o[k] = (o[k] || 0) + 1; };
function bp4Err(msg) { const e = new Error('BP3_COMMIT：' + msg); e.code = 'BP3_COMMIT'; BP4_S.err++; BP4_S.errLast = String(msg).slice(0, 200); return e; }
// 障害注入（試験だけが使う。仕様書40章の注入点）：'contact'＝解決の直前、'resolve'＝解決のあと（捕球・送球のあと）、'commit'＝反映の途中（成績を書く前の確かめのあと）
function bp4Inject(point) { BP4_S.inject = point || null; return BP4_S.inject; }
const bp4Hit = point => { if (BP4_S.inject === point) { BP4_S.inject = null; throw bp4Err('試験の障害注入（' + point + '）'); } };
// 打球の方向（度、一塁側が正）→ 引っぱり・センター・流し（±15°で3つに分ける）と、左・中・右
function bp4Spray(ph, side) { const a = Number(ph) || 0; if (Math.abs(a) <= 15) return 'cent'; const pull = side === 'L' ? a > 0 : a < 0; return pull ? 'pull' : 'oppo'; }
const bp4Dir = ph => (Number(ph) || 0) < -15 ? '左' : (Number(ph) || 0) > 15 ? '右' : '中';
// バレル：打球の速さと角度（公開されている定義の近似。158 km/h 以上で 26〜30°、速いほど広がり、186 km/h で 8〜50°）
function bp4Barrel(vKmh, th) { const v = Number(vKmh) || 0, a = Number(th) || 0; if (v < 158) return false; const x = Math.min(v, 186.7) - 157.7; return a >= Math.max(8, 26 - x * 18 / 29) && a <= Math.min(50, 30 + x * 20 / 29); }
const bp4BbType = th => th < 10 ? 'gb' : th < 25 ? 'ld' : 'fb';
// ---- 一球の結果を決めなおす（leadResponse の包みから呼ばれる。shadow の記録 bp2Record のあと） ----
// out：もとの一球の結果（{k:'inplay', r}）。rec：bp2Record が返した { res, gen }（res＝BP3.resolve の結果）
function bp4Commit(st, out, rec) {
  if (!out || out.k !== 'inplay' || !out.r) return out;
  const r0 = out.r;
  if (r0.solo || r0.c === 'BUNT' || r0.mid || r0.mis) { BP4_S.skip++; bp4Inc(BP4_S.skipWhy, r0.solo ? 'ソロ専の投手（特殊能力の経路）' : r0.c === 'BUNT' ? 'バント' : r0.mid ? '番外の本塁打の特殊能力（ど真ん中の被弾）' : '番外の本塁打の特殊能力（芯を外しても被弾）'); return out; } // 先に対象外と決めたプレー
  if (!rec || rec.err || !rec.res) throw bp4Err('物理の解決がない（' + (rec && rec.err || '記録の失敗') + '）');
  const res = rec.res, gen = rec.gen || {};
  if (!res.ok) throw bp4Err('物理の解決の失敗：' + res.err);
  BP4_S.n++;
  if (res.code === 'FOUL') { BP4_S.foul++; bp4Inc(BP4_S.codes, 'FOUL'); return { k: 'foul', phys: 1 }; }
  const c = res.code === 'FC' ? 'GO' : res.code;
  if (!BP4_CODES.includes(c)) throw bp4Err('知らない結果のコード：' + res.code);
  bp4Inc(BP4_S.codes, res.code === '2B' && res.flags.grd ? '2B規' : res.code === '1B' && res.flags.inf ? '1B内' : res.code);
  const r = { c, pc: r0.pc, bp3: res, bp3c: res.code, bp3ph: gen.ph, bp3t: bp4BbType(Number(gen.th) || 0), bp3brl: bp4Barrel(gen.vKmh, gen.th), duelDirection: bp4Spray(gen.ph, st && st.side), legacyC: r0.c, phys: 1 };
  if (c === '1B' && res.flags.inf) r.inf = true;
  if (rec.map) r.bpm = rec.map; // 写像（打球ごとの説明。結果の判定には使わない）
  if (c === 'HR') { try { r.hrd = bp4HrD(st, rec); } catch (e) { console.error('[bp4] hrd', e); } } // 本塁打の飛距離の記録は物理の値（このあとの hrpRec が r.hrd を使う）
  return { k: 'inplay', r };
}
// ---- P4：本塁打の記録（飛距離・打球速度・角度・方向・フェンス・ラッキーゾーン・空調）を物理の打球の値で作る ----
// 旧経路の hrdSide は、方向が決まったあとに飛距離・ラッキーゾーン・空調を「抽選」で決める（物理ではない）。physics-v1 では物理の軌道の値を使い、
// ラッキーゾーン（lz）は「ラッキーゾーンのない形でも越えたか」、空調（ac）は「空調の分の風がなくても越えたか」を、同じ打球を飛ばしなおして決める（抽選しない）。
function bp4Refly(rec, geo) { const L = rec.launch; const f = BP.fly(BP.launch(L.v, BP.U.deg2rad(L.th), BP.U.deg2rad(L.ph), { back: L.back, side: L.side }), geo); return f.summary.end === 'over'; }
function bp4HrD(st, rec) {
  const ph = rec.phys || {}, gen = rec.gen || {}, park = rec.park || {}, map = rec.map, ctx = (st && st.ctx) || {}, N = ctx.N, S = ctx.S, home = ctx.home;
  const pl = ph.projLand, d = pl && Number.isFinite(pl.dist) ? pl.dist : ph.overAt && Number.isFinite(ph.overAt.dist) ? ph.overAt.dist : Number(ph.carry) || 0;
  const V = { phys: 1 }; try { V.pk = typeof parkName === 'function' ? parkName(N, S, home) : ''; } catch (e) { V.pk = ''; }
  if (park.lz && park.geoNoLz) { V.lz = 1; const g0 = map && map.ok ? BPM.geo(park.geoNoLz, map, gen.ph) : park.geoNoLz; V.in = bp4Refly(rec, g0) ? 'st' : 'lz'; }
  if (typeof DOME !== 'undefined' && DOME.includes(home) && typeof acOf === 'function' && N) {
    const A = acOf(N, home), bh = !!st.bottom, m = Number(bh ? A[3] : A[4]) || 1, dm = Math.round(Math.log(m) / 0.035 * 10) / 10;
    let help = 0; if (map && map.ok && map.parts && map.parts.carryAc && m > 1) { const o2 = Object.assign({}, map, { carry: map.carry - map.parts.carryAc }); help = bp4Refly(rec, BPM.geo(park.geo, o2, gen.ph)) ? 0 : 1; }
    V.ac = { k: A[0], n: A[1], m, dm, help, at: bh ? 'home' : 'away' };
  }
  return { d: Math.round(d), ev: Math.round(Number(gen.vKmh) || 0), ang: Math.round(Number(gen.th) || 0), side: bp4Dir(gen.ph), raw: d, fence: ph.overAt && Number.isFinite(ph.overAt.dist) ? Math.round(ph.overAt.dist) : null, fenceH: ph.overAt ? ph.overAt.h : null, v: V, fin: 1, phys: 1, k: 'bp' };
}
// ---- 打席の終わり：解決を試合の状態へ一度だけ反映する（simGameBody の結果の分岐から呼ばれる） ----
// o：{ ctx, r, Bt, F, L, PL, bases, runner, bid, inn, bottom, res0, getOuts, setOuts, scoreRun, bl }（関数はすべて試合の中のもの）
function bp3Apply(o) {
  const r = o && o.r, res = r && r.bp3;
  if (!res || !res.ok) throw bp4Err('反映する解決がない');
  const outs0 = o.getOuts(), c = r.c, fl = res.flags || {};
  // ---- 確かめる（ここまでは何も書きかえない） ----
  if (outs0 !== res.outs0) throw bp4Err(`アウトの数が解決のときとちがう（解決 ${res.outs0}・いま ${outs0}）`);
  const b0 = o.bases.slice(0, 3), map = { B: o.runner, R1: b0[0] || null, R2: b0[1] || null, R3: b0[2] || null };
  for (let i = 0; i < 3; i++) { const now = b0[i] ? String(b0[i].id) : null, was = res.inRunners[i]; if (now !== was) throw bp4Err(`${i + 1}塁の走者が解決のときとちがう（解決 ${was}・いま ${now}）`); }
  if (String(o.bid) !== res.batterId) throw bp4Err(`打者が解決のときとちがう（解決 ${res.batterId}・いま ${o.bid}）`);
  if (!BP4_CODES.includes(c)) throw bp4Err('知らない結果のコード：' + c);
  const seen = {}, use = (w, how) => { if (!map[w]) throw bp4Err(`いない走者（${w}）が${how}に出てくる`); seen[w] = (seen[w] || 0) + 1; };
  for (const x of res.outs) use(x.who, 'アウト'); for (const x of res.runs) use(x.who, '生還');
  const over = outs0 + res.outsAdded >= 3;
  if (res.outsAdded !== res.outs.length || outs0 + res.outsAdded > 3) throw bp4Err(`アウトの数がおかしい（${outs0}＋${res.outsAdded}）`);
  if (!over) res.basesWho.forEach(w => { if (w) use(w, '塁'); });
  for (const w of Object.keys(map)) { if (!map[w]) continue; const n = seen[w] || 0; if (n > 1 || (!over && n !== 1)) throw bp4Err(`走者 ${w} の行き先が${n}つ（アウト・生還・塁のどれか1つのはず）`); }
  if (c === 'HR' && (res.runs.length !== 1 + b0.filter(Boolean).length || res.outsAdded)) throw bp4Err('本塁打なのに全員が生還していない');
  bp4Hit('commit');
  // ---- 反映（ここから先は、ゲームの関数のほかは失敗しない処理だけ） ----
  const L = o.L, PL = o.PL, F = o.F, Bt = o.Bt, hit = c === '1B' || c === '2B' || c === '3B' || c === 'HR', nOn = b0.filter(Boolean).length;
  if (c === 'HR') (o.res0.hre || (o.res0.hre = [])).push([o.bid, F.pit, o.inn, o.bottom ? 1 : 0, nOn, outs0, Bt.runs, F.runs, Bt.phNew === o.bid ? 1 : 0, 0]); // 本塁打の記録（旧経路と同じ形）
  if (fl.sf) L.sf++; else L.ab++;
  if (hit) { L.h++; PL.h++; Bt.hits++; if (c === '2B') L.d++; else if (c === '3B') L.t++; else if (c === 'HR') { L.hr++; PL.hr++; Bt.hrN = (Bt.hrN || 0) + 1; if (nOn === 3) L.gs++; if (!nOn) Bt.soloN = (Bt.soloN || 0) + 1; } }
  bp4Hit('apply'); // P7（D1）：試験の障害注入の場所「成績の反映の途中」（打数・安打などを足したあと。試験で印を立てたときだけ例外）
  if (c === 'GO' && res.outsAdded >= 2 && res.outs.some(x => x.who === 'B')) L.dp++; // 併殺打
  const nE = res.credits.E.length; if (nE) F.err = (Number(F.err) || 0) + nE;
  if (c === 'ROE') { o.runner.er = false; F.tmEO = (Number(F.tmEO) || 0) + 1; } // 失策で出た打者の得点は自責にならない・失策で増えたアウト（自責点の判定）
  // アウトと生還を時刻の順に（同じ時刻はアウトが先。解決の裁定と同じ）
  const evs = [].concat(res.outs.map(x => ({ t: x.t, k: 0, x })), res.runs.map(x => ({ t: x.t, k: 1, x }))).sort((a, b) => a.t - b.t || a.k - b.k);
  let outs = outs0; const at = obj => o.bases.indexOf(obj);
  for (const e of evs) {
    const w = e.x.who, obj = map[w], i = at(obj);
    if (e.k === 0) { outs++; o.setOuts(outs); PL.outs++; if (i >= 0) o.bases[i] = null; if (w !== 'B' && (hit || e.x.how === 'tag')) o.bl(obj.id).oob++; else if (w === 'B' && hit) L.oob++; } // 走塁死：安打のあいだ・タッチのアウト
    else { if (i >= 0) o.bases[i] = null; if (c === 'HR' && w === 'B') F.soloOK = obj; o.scoreRun(Bt, F, obj, e.x.rbi ? o.bid : null); if (c === 'HR' && w === 'B') F.soloOK = null; }
  }
  if (outs < 3) for (let i = 0; i < 3; i++) { const w = res.basesWho[i]; o.bases[i] = w ? map[w] : null; }
  // 走者の進塁の機会（旧経路と同じ数え方：単打で二塁走者・一塁走者、二塁打で一塁走者）
  if ((c === '1B' && !fl.inf) || c === '2B') {
    const fin = w => res.runs.some(x => x.who === w) ? 4 : (res.basesWho.indexOf(w) + 1);
    if (c === '1B') { if (map.R2) { const RB = o.bl(map.R2.id); RB.xbo++; if (fin('R2') === 4) RB.xbt++; } if (map.R1 && fin('R2') !== 3) { const RB = o.bl(map.R1.id); RB.xbo++; if (fin('R1') >= 3) RB.xbt++; } }
    else if (map.R1) { const RB = o.bl(map.R1.id); RB.xbo++; if (fin('R1') === 4) RB.xbt++; }
  }
  // 結果の文字（旧経路と同じ言葉。処理した野手・打球の方向から決める。抽選しない）
  const pos = res.primary && res.primary.pos || '', ps = BP4_PS[pos] || '', two = res.outsAdded >= 2;
  const dirC = BP4_OF[pos] ? ps : bp4Dir(r.bp3ph);
  let code;
  if (c === 'HR') code = bp4Dir(r.bp3ph) + '本';
  else if (c === '1B') code = (fl.inf ? ps : dirC) + '安';
  else if (c === '2B') code = dirC + '2';
  else if (c === '3B') code = dirC + '3';
  else if (c === 'ROE') code = (BP4_PS[res.credits.E[0]] || ps) + '失';
  else if (c === 'GO') code = ps + (two && res.outs.some(x => x.who === 'B') ? '併' : 'ゴロ');
  else if (c === 'FO') code = ps + (fl.sf ? '犠飛' : '飛') + (two ? '併' : '');
  else code = ps + '直' + (two ? '併' : '');
  if (c === 'HR' && r.hrd && r.hrd.phys) { try { const rec = r.hrdRec; if (rec) { rec[22] = [r.hrd.d, r.hrd.ev, r.hrd.ang, r.hrd.side]; rec[23] = r.hrd.v; } } catch (e) { console.error('[bp4] hrd rec', e); } } // P4：物理の値（hrpRec が先に r.hrd から飛距離を書いている。球場・ラッキーゾーン・空調の欄もここで）
  else if (c === 'HR' && typeof hrdSide === 'function') { try { hrdSide(o.ctx, r, code[0], Bt, o.bid); } catch (e) { console.error('[bp4] hrv side', e); } }
  bp4Fd(o.ctx, F, res, c);
  BP4_S.apply++;
  return { code, outs };
}
// 守備の記録：解決の刺殺・補殺・失策・併殺を、その守備位置の選手につける（旧経路の担当の抽選 fdEv は使わない）
function bp4Fd(ctx, F, res, c) {
  try {
    if (typeof fdOn !== 'function' || !fdOn(ctx)) return;
    const A = fdAlign(ctx, F), R = ps => fdRec(ctx, F, A, ps), T = fdT(ctx, F), t = (i, n = 1) => { if (T) T[i] = (Number(T[i]) || 0) + n; };
    const prim = res.primary && res.primary.pos, cr = res.credits;
    if (prim && c !== 'HR') { const q = R(prim); if (q) { q[FDI.BIZ]++; t(0); if (res.outsAdded > 0 && c !== 'ROE') { q[FDI.PM]++; t(1); } else if (c === '1B' || c === '2B' || c === '3B') q[FDI.HZ]++; } }
    for (const ps of cr.PO) { const q = R(ps); if (q) q[FDI.PO]++; }
    for (const ps of cr.A) { const q = R(ps); if (q) q[FDI.A]++; }
    const te = (cr.TE || []).slice();
    for (const ps of cr.E) { const q = R(ps); if (q) { q[FDI.E]++; const j = te.indexOf(ps); if (j >= 0) { q[FDI.TE]++; te.splice(j, 1); } } t(2); }
    if (res.flags.dp && cr.DP.length) { for (const ps of new Set(cr.DP)) { const q = R(ps); if (q) q[FDI.DP]++; } t(3); }
    // 外野手の捕殺（送球で走者をアウトにした）・捕手の本塁のタッチアウト
    for (const x of res.outs) {
      if (x.who === 'B' && x.how !== 'tag') continue;
      if (x.how === 'tag' && cr.A.some(ps => BP4_OF[ps])) { const ps = cr.A.find(p => BP4_OF[p]), q = R(ps); if (q) q[FDI.KILL]++; t(6); }
      if (x.how === 'tag' && x.base === 4) { const q = R('C'); if (q) q[FDI.TAGO] = (Number(q[FDI.TAGO]) || 0) + 1; }
    }
  } catch (e) { console.error('[bp4] fd', e); }
}
function bp4Summary() { return { model: BP4_VER.model, play: typeof BP3 !== 'undefined' && BP3 ? BP3.VER.model : null, decided: BP4_S.n, foul: BP4_S.foul, applied: BP4_S.apply, skipped: BP4_S.skip, skipWhy: BP4_S.skipWhy, codes: BP4_S.codes, errors: BP4_S.err, errLast: BP4_S.errLast, legacyRoute: { n: BP4_S.noN, byKind: BP4_S.noNKind, note: 'physics-v1 のセーブでも、ゲームのデータ（N）を持たない試合（交流試合・国際大会・自分の選手の試合など）のインプレーの打球は旧経路で決めた。その数（P3-2 では対象外）' }, note: 'physics-v1 で物理が決めたインプレーの打球の数（decided）・ファウルにした数（foul）・打席の終わりに反映した数（applied）。対象外として旧経路にした数（skipped・legacyRoute）。係数はすべて仮（P6 で校正）' }; }
const BP4_COVERAGE = Object.freeze([
  { k: 'optin', t: 'physics-v1 は選んだ人だけ。ブラウザの設定（物理エンジン〈試験版〉）・ヘッドレスの setPhysicsMode・AI DIRECT の physics --set から選べる（P7）。既定は legacy、旧セーブも legacy のまま。既知の差は getPhysicsCoverage の knownDiffs', st: '仕様' },
  { k: 'path', t: '物理で決めるのは、一球ごとの判定（既定の設定）のインプレーの打球だけ。従来の打席判定（設定で「従来」）・バント・スクイズ・セーフティバント・ソロ専の投手は旧経路のまま。試合の種類では、公式戦・ポストシーズン・紅白戦・ファーム日本選手権・フレッシュオールスターは物理。ゲームのデータ（N）を持たない試合（交流試合・国際大会・自分の選手の試合・マイナーなど）は旧経路のまま（数は commit.legacyRoute）', st: '一部' },
  { k: 'stats', t: '打者・投手の成績（打数・安打・二塁打・三塁打・本塁打・犠飛・併殺打・走塁死・進塁の機会）・得点・打点・自責点の判定・WPA・RE24 は、反映のあとの状態から旧経路と同じ関数で数える。成績の全体の照合（打席＝打数＋四死球＋犠打飛など）は P4 で行う', st: '一部（P4）' },
  { k: 'fielding', t: '守備の記録は、解決の刺殺・補殺・失策・併殺をその守備位置の選手につける（旧経路の担当の抽選はしない）。守備指標（UZR・DRS）の作り方の見直しは P4', st: '一部（P4）' },
  { k: 'abilities', t: 'P4：能力・特殊能力・チーム特性・試合采配・ボール・球場の空調・1035 の配球の効果を、物理の打球の入力（接触の質・打球の速さ・飛び・打ち出しの角度・失策・内野安打の出だし）へ写す（tm_O53_99_zzzgmap.js・getPhysicsCoverage の map）。番外の本塁打の特殊能力（ど真ん中・芯を外しても被弾）とソロ専は旧経路。虎の意地・元祖貧打などの得点の規則は、得点の関数の中なので入る', st: '写像（P4）' },
  { k: 'hrrec', t: 'P4：本塁打の記録の飛距離・打球速度・角度・方向・フェンス・ラッキーゾーン・空調は、物理の打球の値（抽選しない）。ラッキーゾーンは「ない形でも越えたか」、空調は「空調の分の風がなくても越えたか」を飛ばしなおして決める', st: '物理（P4）' },
  { k: 'foul', t: '物理でファウルになった打球はファウルの球にする（旧経路のファウルの確率はそのまま。ファウルの全体の数は P6 でも校正していない：P6 の校正はインプレーの結果だけを legacy と比べた）', st: '仮' },
  { k: 'text', t: '結果の文字（例：遊ゴロ・中安・左本）は処理した野手と打球の方向から作る。中継・記事・実況は、反映した結果（文字・コード）を使う。打球の映像は旧経路のまま（物理の軌道は使っていない：P7）', st: '一部' },
  { k: 'error', t: '解決・反映に失敗したプレーは旧判定に置きかえず、エラー（BP3_COMMIT）で止める。ヘッドレスの書きこみの命令は命令の前の状態にもどる。ブラウザ版も、1日の処理・監督の1試合・試合采配の1節の前の状態にもどし、その「次の日へ」の操作の残りを止めて、おしらせで知らせる（その日はやりなおしになる）。1日の処理のあとの毎日の処理（けが・二軍・CPU の補強など）は、その日の分としてそのまま進む。ブラウザの乱数（Math.random）はもどせない', st: '仕様' },
  { k: 'save', t: 'セーブに入るのはモード（bpMode＝physics-v1）とモデルの版（bpModeVer）だけ。版のちがう physics-v1 のセーブは、黙って今の版で進めず、エラーで止める（選びなおすと今の版になる）', st: '仕様' },
  { k: 'calib', t: 'P6 で、打ち出しの角度・空気抵抗・野手の反応と送球・併殺・外野の後退とフェンス際の係数を、legacy の総合成績（打率・本塁打・二塁打・失策・併殺・得点）に合わせて校正した（getPhysicsCalibration）。実際の打球の測定や NPB の記録での校正ではない。走者の判断の多くとファウルの数は仮のまま', st: '一部（P6）' },
  { k: 'era', t: 'P6 の校正は 2004年（巨人）の legacy に合わせた。2010年・2011年（統一球）の検証では、本塁打・得点・二塁打が legacy より少なく、P6 の合格の基準を外れた。物理の本塁打が旧方式の本塁打の式にない材料（旧方式の BABIP の残り・ミート・バットコントロール・弾道）で動くことと、フェンスを越えるかどうかの境目の現象で本塁打が少ない環境ほど反応が大きいことによる。係数の値では直らない（写像の作り直しが必要）', st: '既知の差' },
]);
const BP4 = Object.freeze({ VER: BP4_VER, COVERAGE: BP4_COVERAGE, commit: bp4Commit, apply: bp3Apply, summary: bp4Summary, reset: bp4Reset, inject: bp4Inject, spray: bp4Spray, barrel: bp4Barrel });
try { if (typeof window !== 'undefined' && !window.__HEADLESS) window.__bp4 = BP4; } catch (e) { }
