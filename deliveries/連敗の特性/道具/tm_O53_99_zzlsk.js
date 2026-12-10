/* ==== チーム特性「連敗」（2019ヤクルト16連敗・2002横浜13連敗・2008横浜14連敗・2009横浜開幕6連敗・2007ヤクルト7連敗×3・1995阪神開幕5連敗）— tm_O53_99_zzlsk.js ==== */
// ---------------------------------------------------------------------------------------------
// ・その年のその球団は、シーズン中に必ず決まった数の連敗をする（公式戦だけ）。
// ・開幕の連敗（2009横浜6・1995阪神5）：開幕から N 試合。そのあとはふつうの試合（必ず勝つなどはしない）。
// ・シーズン中の連敗：はじまる試合は年と球団から決まる（ハッシュ。ゲームの乱数は使わない）。そこから N 敗するまで。そのあともふつうの試合。
//   2007ヤクルトの 7連敗×3 は、シーズンを3つに分けて、それぞれの中ではじまる。
// ・引き分けは連敗を止めない（NPB の数え方：引き分けをはさむ連敗）。N 敗に数えないので、N 敗するまで続く。
// ・連敗の試合でしていること（大正義打線と同じエンジンの口 dsdConv・dsdBlock を外から包む。エンジン・1035 FINAL の中は変えない）：
//   その球団の打席：同点・逆転になりうる場面の安打は凡打にする（走者なしの単打・二塁打・三塁打はそのまま。本塁打は同点・逆転になるときだけ二塁打）。
//                   同点・逆転になる得点は入れない（最後の守り）。
//   相手の打席：相手がリードしていないとき、6回まではライナーの凡打を単打に、2死の外野フライを単打に。7回からは打球が前に飛んだ凡打を本塁打に。
// ・設定（球場・リーグ設定のいちばん下）で、6つの特性をそれぞれオン・オフ（初期設定はすべてオン）。その年のその球団でないときは働かない。
// ・記録は tmLeague(N).lsk（年ごと）。前のセーブは読める（ないときは作る）。
// ---------------------------------------------------------------------------------------------
const LSK_DEF = [
  { k: 's2019', tid: 'S', y: 2019, n: 16, times: 1, open: false, nm: '2019年ヤクルト：16連敗' },
  { k: 'yb2002', tid: 'YB', y: 2002, n: 13, times: 1, open: false, nm: '2002年横浜：13連敗' },
  { k: 'yb2008', tid: 'YB', y: 2008, n: 14, times: 1, open: false, nm: '2008年横浜：14連敗' },
  { k: 'yb2009', tid: 'YB', y: 2009, n: 6, times: 1, open: true, nm: '2009年横浜：開幕6連敗' },
  { k: 's2007', tid: 'S', y: 2007, n: 7, times: 3, open: false, nm: '2007年ヤクルト：7連敗を3回' },
  { k: 't1995', tid: 'T', y: 1995, n: 5, times: 1, open: true, nm: '1995年阪神：開幕5連敗' },
];
const LSK_CNT = { toOut: 0, to2B: 0, blk: 0, oppHit: 0, oppHR: 0, fail: 0, tie: 0 };
const LSK_HIT = new Set(['1B', '2B', '3B', 'HR', 'ROE']);
const LSK_W = new WeakMap();
function lskYear(tid) { const t = TEAMS.find(x => x.id === tid); return t ? num(t.ry) : 0; }
function lskDefs() { return LSK_DEF.filter(d => lskYear(d.tid) === d.y); }
function lskCfg(N) { const c = npbCfg(N); c.lsk = isObj(c.lsk) ? c.lsk : {}; return c.lsk; }
function lskOnK(N, k) { return !!N && lskCfg(N)[k] !== 'off'; }
function lskStore(N) { const Z = tmLeague(N); return Z.lsk = isObj(Z.lsk) ? Z.lsk : {}; }
// その年の計画：はじまる試合（その球団の何試合目のあとか。0＝開幕）と、数えた敗戦
function lskPlan(N, S, d) {
  const K = lskStore(N); if (!isObj(K.s) || K.s.y !== num(S.y)) K.s = { y: num(S.y), p: {} };
  let P = K.s.p[d.k]; if (isObj(P)) return P;
  const G = Math.max(40, num(S.N) || 140), st = [];
  if (d.open) st.push(0);
  else for (let i = 0; i < d.times; i++) {
    const lo = Math.floor(G * i / d.times) + (i ? 5 : Math.round(G * 0.12)), hi = Math.floor(G * (i + 1) / d.times) - d.n - (i === d.times - 1 ? Math.round(G * 0.12) : 5);
    st.push(lo + hashStr(`lsk|${S.y}|${d.k}|${i}`) % Math.max(1, hi - lo + 1));
  }
  P = K.s.p[d.k] = { st: st.map(s => ({ s, lost: 0, done: false, fail: 0, tie: 0, g: [], d0: '', d1: '' })) };
  return P;
}
// この試合でその球団が「連敗の試合」か（試合ごとに1回だけ決める）
function lskAct(ctx) {
  const N = ctx && ctx.N, S = ctx && ctx.S; if (!N || !S || ctx.kind !== 'R') return null;
  let A = LSK_W.get(ctx); if (A) return A.on ? A : null;
  A = { on: false };
  for (const d of lskDefs()) {
    if (!(ctx.home === d.tid || ctx.away === d.tid) || !lskOnK(N, d.k)) continue;
    const P = lskPlan(N, S, d), gp = tmTeamGames(S, d.tid), R = P.st.find(r => !r.done && gp >= r.s);
    if (!R) continue;
    A = { on: true, d, R, tid: d.tid, opp: ctx.home === d.tid ? ctx.away : ctx.home, key: `${S.y}|${num(ctx.sink && ctx.sink.round)}|${ctx.home}|${ctx.away}` };
    R.cur = A.key; // 試合のあとで、この試合を数える印
    break; // 2つの球団が同じ試合で連敗の試合になることは、同じ年の特性の組み合わせではない
  }
  LSK_W.set(ctx, A); return A.on ? A : null;
}
const lskRunners = bases => (bases && bases[0] ? 1 : 0) + (bases && bases[1] ? 1 : 0) + (bases && bases[2] ? 1 : 0);
// 打席の結果の判断（エンジンと観戦画面で同じ判断にする）。返り値：新しい結果のコード、または null（そのまま）
function lskDecide(A, batTid, c, myR, opR, nRun, inn, outs) {
  if (batTid === A.tid) { // 連敗する球団の打席
    if (!LSK_HIT.has(c)) return null;
    if (myR + nRun + 1 < opR) return null; // 同点にも届かない
    if (nRun === 0) return c === 'HR' ? '2B' : null; // 走者なしの単打・二塁打・三塁打はそのまま
    return c === '1B' || c === 'ROE' ? 'GO' : 'FO';
  }
  if (batTid === A.opp) { // 相手の打席：リードしていないとき
    if (opR > myR) return null;
    if (inn >= 7) return c === 'GO' || c === 'FO' || c === 'LO' ? 'HR' : null;
    if (c === 'LO') return '1B';
    if (c === 'FO' && outs === 2) return '1B';
  }
  return null;
}
if (typeof dsdConv === 'function') {
  const _c = dsdConv; dsdConv = function (ctx, Bt, F, bases, inn, outs, bottom, r) {
    r = _c.apply(this, arguments) || r;
    try {
      if (!r || !Bt || !Bt.T || !F || !F.T) return r; const A = lskAct(ctx); if (!A) return r;
      const bat = Bt.T.id, myR = num(bat === A.tid ? Bt.runs : F.runs), opR = num(bat === A.tid ? F.runs : Bt.runs);
      const c = lskDecide(A, bat, r.c, myR, opR, lskRunners(bases), num(inn), num(outs));
      if (!c) return r;
      if (bat === A.tid) { if (c === '2B') LSK_CNT.to2B++; else LSK_CNT.toOut++; } else if (c === 'HR') LSK_CNT.oppHR++; else LSK_CNT.oppHit++;
      return { c, pc: r.pc, z: r.z, lsk: 1 };
    } catch (e) { console.error('[lsk] conv', e); return r; }
  };
}
if (typeof dsdBlock === 'function') {
  const _b = dsdBlock; dsdBlock = function (ctx, Bt, F, runner) {
    try { if (Bt && Bt.T && F) { const A = lskAct(ctx); if (A && Bt.T.id === A.tid && num(Bt.runs) + 1 >= num(F.runs)) { LSK_CNT.blk++; return true; } } } catch (e) { console.error('[lsk] block', e); }
    return _b.apply(this, arguments);
  };
}
// 試合のあと：連敗の試合の結果を数える
if (typeof tmAfterGame === 'function') {
  const _ag = tmAfterGame; tmAfterGame = function (N, S, cur, res, live) {
    try {
      if (N && S && cur && cur.kind === 'R' && res) for (const d of lskDefs()) {
        if (!(cur.h === d.tid || cur.a === d.tid) || !lskOnK(N, d.k)) continue;
        const key = `${S.y}|${num(cur.round)}|${cur.h}|${cur.a}`, P = lskPlan(N, S, d), R = P.st.find(r => !r.done && r.cur === key); if (!R) continue; R.cur = '';
        const me = cur.h === d.tid ? res.hs : res.as, op = cur.h === d.tid ? res.as : res.hs; let dt = ''; try { dt = rdDate(S, cur.round); } catch (e) { }
        if (!R.d0) R.d0 = dt;
        if (me < op) { R.lost++; R.g.push(`${me}-${op}`); } else if (me > op) { R.fail++; LSK_CNT.fail++; R.lost = 0; R.g = []; R.d0 = ''; } else { R.tie++; LSK_CNT.tie++; R.g.push(`${me}-${op}分`); }
        if (R.lost >= d.n) { R.done = true; R.d1 = dt; }
      }
    } catch (e) { console.error('[lsk] after', e); }
    return _ag.apply(this, arguments);
  };
}
// ---- 設定（球場・リーグ設定のいちばん下） ----
function lskLabel(N) { const ds = lskDefs(); if (!ds.length) return '対象の球団なし'; const on = ds.filter(d => lskOnK(N, d.k)).length; return on === ds.length ? 'あり' : on ? `${on}/${ds.length}` : 'なし'; }
function lskStatus(N, d) {
  const S = N.S, K = lskStore(N); if (!S || lskYear(d.tid) !== d.y) return '対象外';
  const P = isObj(K.s) && K.s.y === num(S.y) ? K.s.p[d.k] : null; if (!P) return 'まだ始まっていない';
  return P.st.map((r, i) => `${d.times > 1 ? `${i + 1}回目：` : ''}${r.done ? `${r.d0}〜${r.d1}に${d.n}連敗` : r.lost ? `いま${r.lost}連敗中` : r.s ? `${r.s}試合目のあとから` : '開幕から'}`).join('／');
}
async function lskMenu(sc, N) {
  for (;;) {
    const items = LSK_DEF.map(d => ({ label: d.nm, right: lskYear(d.tid) !== d.y ? `対象外（${d.y}年でない）` : lskOnK(N, d.k) ? 'あり' : 'なし' }));
    items.push({ label: 'すべてあり（初期設定）' }, { label: 'すべてなし' });
    const ds = lskDefs(), note = `その年のその球団だけに働く。公式戦だけ。引き分けは連敗を止めない。連敗のあとはふつうの試合（必ず勝つなどはしない）。\n${ds.length ? ds.map(d => `・${d.nm}：${lskOnK(N, d.k) ? lskStatus(N, d) : 'なし'}`).join('\n') : '・いまのリーグに対象の球団はない'}`;
    const j = await sc.pick('チーム特性：連敗', items, { note });
    if (j < 0 || j == null) return;
    const C = lskCfg(N);
    if (j < LSK_DEF.length) { const d = LSK_DEF[j]; C[d.k] = lskOnK(N, d.k) ? 'off' : 'on'; sc.say(`${d.nm}：${C[d.k] === 'off' ? 'なし' : 'あり'}`); }
    else if (j === LSK_DEF.length) { for (const d of LSK_DEF) C[d.k] = 'on'; sc.say('連敗の特性：すべてあり'); }
    else { for (const d of LSK_DEF) C[d.k] = 'off'; sc.say('連敗の特性：すべてなし'); }
  }
}
{ const _sm = npbStadiumMenu; npbStadiumMenu = async function (sc, g, N) {
  if (!sc || typeof sc.pick !== 'function') return _sm.apply(this, arguments);
  const own = Object.prototype.hasOwnProperty.call(sc, 'pick'), op = sc.pick;
  sc.pick = async function (title, items, o) {
    if (title === '球場・リーグ設定' && Array.isArray(items)) {
      const it = items.concat([{ label: 'チーム特性：連敗', right: lskLabel(N) }]), k = await op.call(this, title, it, o);
      if (k === it.length - 1) { try { await lskMenu(sc, N); } catch (e) { console.error('[lsk] menu', e); } }
      return k;
    }
    return op.apply(this, arguments);
  };
  try { return await _sm.apply(this, arguments); } finally { if (own) sc.pick = op; else delete sc.pick; }
}; }
// ---- 観戦の画面：打球の動きも結果に合わせる（大正義打線と同じ。試合の結果・乱数は変えない） ----
if (typeof lvBatted === 'function') {
  const _lb = lvBatted; lvBatted = function (r, b, p) {
    try {
      const V = typeof DSD_V !== 'undefined' ? DSD_V : null;
      if (V && V.ctx && r && b) { const A = lskAct(V.ctx);
        if (A) { const myHome = A.tid === V.ctx.home, bat = b.team, myR = num(myHome ? V.hs : V.as), opR = num(myHome ? V.as : V.hs);
          if (bat === A.tid || bat === A.opp) { const c = lskDecide(A, bat, r.c, myR, opR, lskRunners(V.bases || []), num(V.inn), num(V.outs)); if (c) return _lb.call(this, Object.assign({}, r, { c }), b, p); } } }
    } catch (e) { console.error('[lsk] live', e); }
    return _lb.apply(this, arguments);
  };
}
if (typeof window !== 'undefined') window.__lsk = { cnt: LSK_CNT, defs: LSK_DEF, active: lskDefs, store: N => lskStore(N), cfg: N => lskCfg(N), status: (N, k) => lskStatus(N, LSK_DEF.find(d => d.k === k)) };
