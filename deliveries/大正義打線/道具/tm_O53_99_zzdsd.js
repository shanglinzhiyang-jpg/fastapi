/* ==== チーム特性「大正義打線」（2000〜2005年・2007〜2010年の巨人）— tm_O53_99_zzdsd.js ==== */
// ---------------------------------------------------------------------------------------------
// ・月に1回必ず、巨人が「13本塁打・13得点」の試合をする。13点はすべてソロ本塁打の点で、相手投手の自責点にしない。
// ・その月の巨人の公式戦のうち、はじめの3試合のどれか（年・月で決まる）をその試合にする。13本に届かなかったら、その月の次の巨人の試合でやり直す。
// ・その試合の巨人：走者がいないときの打席で、打球が前に飛んだら本塁打にする（イニングごとの目安：1回2本・2回4本…8回までに13本）。
//   三振・四球・死球はそのまま。本塁打のほかの得点は入れない。走者がいるときの本塁打と、13本のあとの本塁打は二塁打にする。
// ・投球は捕手リードAI 1035 FINAL がふだんどおり決める（1035 の中は変えない）。打球の結果だけをあとで本塁打にする。
// ・設定でオン・オフ（初期設定はオン）。巨人がその年でないときは働かない。公式戦だけ。
// ・エンジンの口は2つ（打席の結果 dsdConv、得点 dsdBlock）。どちらも巨人の打席・得点だけを見る。
// ---------------------------------------------------------------------------------------------
const DSD_YEARS = [2000, 2001, 2002, 2003, 2004, 2005, 2007, 2008, 2009, 2010], DSD_N = 13, DSD_CNT = { blk: 0, hr: 0, to2b: 0 };
const DSD_INPLAY = new Set(['1B', '2B', '3B', 'GO', 'FO', 'LO', 'ROE']);
const DSD_W = new WeakMap();
function dsdYear() { const t = TEAMS.find(x => x.id === 'G'); return t ? num(t.ry) : 0; }
function dsdEligible() { return DSD_YEARS.includes(dsdYear()); }
function dsdOn(N) { return !!N && dsdEligible() && npbCfg(N).dsd !== 'off'; }
function dsdStore(N) { const Z = tmLeague(N); return Z.dsd = isObj(Z.dsd) ? Z.dsd : {}; }
function dsdRounds(S, m) { const out = []; for (let r = 0; r < num(S.N); r++) { let x; try { x = rdMD(S, r); } catch (e) { break; } if (x.m < m) continue; if (x.m > m) break; try { if (roundPairs(S, r).some(([h, a]) => h === 'G' || a === 'G')) out.push(r); } catch (e) { } } return out; }
function dsdMonth(N, S, m) {
  const K = dsdStore(N); if (!isObj(K.s) || K.s.y !== num(S.y)) K.s = { y: num(S.y), mon: {} };
  const M = K.s.mon; if (!isObj(M[m])) { const rs = dsdRounds(S, m), k = rs.length ? hashStr(`dsd|${S.y}|${m}`) % Math.min(3, rs.length) : 0; M[m] = { t: rs.length ? rs[k] : 0, done: null, d: null }; }
  return M[m];
}
// この試合が「大正義打線」の試合か（試合ごとに1回だけ決める）
function dsdAct(ctx) {
  const N = ctx && ctx.N, S = ctx && ctx.S; if (!N || !S || ctx.kind !== 'R' || !(ctx.home === 'G' || ctx.away === 'G')) return null;
  let A = DSD_W.get(ctx); if (A) return A.on ? A : null;
  if (!dsdOn(N)) { DSD_W.set(ctx, { on: false }); return null; }
  const round = num(ctx.sink && ctx.sink.round), m = rdMD(S, round).m, R = dsdMonth(N, S, m), key = `${S.y}|${round}|${ctx.home}|${ctx.away}`;
  A = { on: (!R.done || R.done === key) && round >= num(R.t), key, R, m, round, pend: 0 }; DSD_W.set(ctx, A); return A.on ? A : null;
}
const dsdNeed = inn => inn >= 8 ? DSD_N : Math.ceil(DSD_N * inn / 8);
// 打席の結果（エンジンの口）：巨人の打席だけ
function dsdConv(ctx, Bt, F, bases, inn, outs, bottom, r) {
  if (!r || !Bt || !Bt.T || Bt.T.id !== 'G') return r;
  const A = dsdAct(ctx); if (!A) return r; A.pend = 0;
  const empty = !(bases && (bases[0] || bases[1] || bases[2])), n = num(Bt.runs);
  if (n >= DSD_N || !empty) { if (r.c === 'HR') { DSD_CNT.to2b++; return { c: '2B', pc: r.pc, z: r.z, dsd: 2 }; } return r; }
  if (r.c === 'HR') { A.pend = 1; return r; } // 走者なしの本塁打はそのまま数える
  if (n < dsdNeed(inn) && DSD_INPLAY.has(r.c)) { A.pend = 1; DSD_CNT.hr++; return { c: 'HR', pc: r.pc, z: r.z, dsd: 1 }; }
  return r;
}
// 得点（エンジンの口）：真＝この得点を入れない
function dsdBlock(ctx, Bt, F, runner) {
  if (!Bt || !Bt.T || Bt.T.id !== 'G') return false;
  const A = dsdAct(ctx); if (!A) return false;
  if (A.pend && num(Bt.runs) < DSD_N) {
    A.pend = 0; if (runner) runner.er = false; // この13点は自責点にしない
    if (num(Bt.runs) + 1 >= DSD_N && !A.R.done) { A.R.done = A.key; try { A.R.d = rdDate(ctx.S, A.round); } catch (e) { A.R.d = ''; } }
    return false;
  }
  DSD_CNT.blk++; return true;
}
// ---- 設定（球場・リーグ設定のいちばん下） ----
function dsdLabel(N) { if (!dsdEligible()) return `対象外（巨人${dsdYear() || ''}年）`; return dsdOn(N) ? 'あり' : 'なし'; }
async function dsdMenu(sc, N) {
  const on = dsdOn(N), S = N.S, K = dsdStore(N), M = S && isObj(K.s) && K.s.y === num(S.y) ? K.s.mon : {};
  const done = Object.keys(M).map(Number).sort((a, b) => a - b).filter(m => M[m] && M[m].done).map(m => `${m}月（${M[m].d || ''}）`);
  const j = await sc.pick('チーム特性：巨人の大正義打線', [{ label: 'あり（初期設定）', right: on ? '設定中' : '' }, { label: 'なし（ほかの球団と同じ）', right: !on && dsdEligible() ? '設定中' : '' }],
    { note: `2000〜2005年・2007〜2010年の巨人だけに働く（いまの巨人は${dsdYear()}年${dsdEligible() ? '' : '・対象外'}）。\n・月に1回必ず、13本塁打・13得点（すべてソロ本塁打）の試合がある。\n・その13点は、相手投手の自責点にしない。\n・今年の大正義打線の試合：${done.length ? done.join('・') : 'まだない'}` });
  if (j === 0) { npbCfg(N).dsd = 'on'; sc.say('大正義打線：あり'); } else if (j === 1) { npbCfg(N).dsd = 'off'; sc.say('大正義打線：なし'); }
}
{ const _sm = npbStadiumMenu; npbStadiumMenu = async function (sc, g, N) {
  if (!sc || typeof sc.pick !== 'function') return _sm.apply(this, arguments);
  const own = Object.prototype.hasOwnProperty.call(sc, 'pick'), op = sc.pick;
  sc.pick = async function (title, items, o) {
    if (title === '球場・リーグ設定' && Array.isArray(items)) {
      const it = items.concat([{ label: 'チーム特性：巨人の大正義打線', right: dsdLabel(N) }]), k = await op.call(this, title, it, o);
      if (k === it.length - 1) { try { await dsdMenu(sc, N); } catch (e) { console.error('[dsd] menu', e); } }
      return k;
    }
    return op.apply(this, arguments);
  };
  try { return await _sm.apply(this, arguments); } finally { if (own) sc.pick = op; else delete sc.pick; }
}; }

// ---- ライブの画面：打球の動きも、結果と同じ本塁打（二塁打）にする ----
//  ライブでは、捕手リードの打席の最後の1球の打球の動き（lvBatted）が、打席の結果の口（dsdConv）より先に作られる。
//  同じ条件（走者なし・巨人の得点・回・前に飛んだ打球）で先に判断して、打球の動きを結果に合わせる（試合の結果・乱数は変えない。画面だけ）。
let DSD_V = null;
if (typeof lvPump === 'function') { const _lp = lvPump; lvPump = function (V, val) { DSD_V = V || null; return _lp.apply(this, arguments); }; }
function dsdLiveC(r, b) {
  const V = DSD_V; if (!V || !V.ctx || !r || !b || b.team !== 'G') return null;
  const A = dsdAct(V.ctx); if (!A) return null;
  const g = V.ctx.home === 'G', n = num(g ? V.hs : V.as), bs = V.bases || [], empty = !(bs[0] || bs[1] || bs[2]);
  if (n >= DSD_N || !empty) return r.c === 'HR' ? '2B' : null;
  if (r.c !== 'HR' && n < dsdNeed(num(V.inn)) && DSD_INPLAY.has(r.c)) return 'HR';
  return null;
}
if (typeof lvBatted === 'function') { const _lb = lvBatted; lvBatted = function (r, b, p) { try { const c = dsdLiveC(r, b); if (c) return _lb.call(this, Object.assign({}, r, { c }), b, p); } catch (e) { console.error('[dsd] live', e); } return _lb.apply(this, arguments); }; }
if (typeof window !== 'undefined') window.__dsd = { cnt: DSD_CNT, on: N => dsdOn(N), year: dsdYear, store: N => dsdStore(N) };
