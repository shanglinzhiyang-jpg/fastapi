/* ==== 敬遠の記録（打者が受けた敬遠） — ユーザーの依頼「記録に敬遠数を記録する」（2026-12-10） ==== */
// これまで：投手が与えた敬遠は、修正22（tm_O53_99_pstat.js）から数えて（Pp.IBB＝43）、年度別「被打の内訳」・選手の「被打率の内訳」に出していた。
//           打者が受けた敬遠は、どこにも数えていなかった。
// ここで足すもの：
//  1) 打者の成績の配列の後ろに 2 つ足す（43：敬遠、44：敬遠を数えた試合）。前のセーブの配列は短いまま読めて、0 から数える（修正22 の投手と同じやり方）。
//     44 は「この記録を数えた試合」。試合数（B.G）と同じなら、その年は全部の試合を数えている。0 の年は数える前の年なので「－」を出す（数字を作らない）。
//  2) 数え方：打席のあと（apaHook。修正22 と同じ入り口）に、敬遠（結果が四球で ibb の印がある打席）を、その試合の打者ごとの数に足す。
//     試合のおわりの成績の集計（simGameBody の sink.bat）で、配列の 43・44 に足す。sink.bat は試合のおわりにしか呼ばれない（呼ぶ所は 2 か所だけ）。
//     試合の結果・乱数・AI の判断は読むだけで変えない（RND などを呼ばない）。セーブに新しいキーは足さない（配列の後ろだけ）。
//  3) 見せる所：年度別の「その他」（二軍の右。ほかの指標といっしょに）・「打撃の内訳」のタイル（今季・通算）・記録の「指標」ランキング（打者「選球」・投手「被打」）。
//     歴代記録（SREC・CREC）には入れない（数える前の年が 0 になり、正しくないため）。二軍は数えていないので「－」。
const IBB_I = 43, IBB_G = 44; // 打者の配列の位置（BL＝43 の後ろ）
const IBB_W = new WeakMap(); // 試合の投手の行（ctx.__pg）→ { 打者ID: 敬遠の数 }（見えない所に置き、セーブに入れない）
const IBB_SW = new WeakSet(); // 包んだ sink.bat
const ibbHas = a => !!(a && num(a[IBB_G]) > 0);
const ibbN = a => ibbHas(a) ? String(num(a[IBB_I])) : '－';
// 試合のおわりの集計：sink.bat を包み、その試合で数えた敬遠と「数えた試合」を足す
function ibbWrapSink(ctx) {
  const sk = ctx && ctx.sink; if (!sk || typeof sk.bat !== 'function' || IBB_SW.has(sk.bat)) return;
  const _bat = sk.bat;
  const w = function (id) {
    const a = _bat.apply(this, arguments);
    try { const m = ctx.__pg && IBB_W.get(ctx.__pg); if (a && m) { a[IBB_I] = num(a[IBB_I]) + num(m[id]); a[IBB_G] = num(a[IBB_G]) + 1; } } catch (e) { console.error('[ibb] sink', e); }
    return a;
  };
  IBB_SW.add(w); sk.bat = w;
}
// 1 打席のあと
function ibbRec(ctx, x) {
  if (!ctx || !x || x.bid == null) return; const pg = ctx.__pg; if (!pg) return;
  let m = IBB_W.get(pg); if (!m) { m = {}; IBB_W.set(pg, m); }
  ibbWrapSink(ctx);
  if (x.c === 'BB' && x.ibb) m[x.bid] = num(m[x.bid]) + 1;
}
{ const _ah = apaHook; apaHook = function (ctx, x) { const r = _ah.apply(this, arguments); try { ibbRec(ctx, x); } catch (e) { console.error('[ibb] rec', e); } return r; }; }

// ---- 年度別に「その他」の切りかえ（ユーザーの依頼 2026-12-10：二軍の右に「その他」を足し、ほかの指標と敬遠をそこに） ----
// 列：敬遠・盗塁死・得点圏（打率）・満塁弾（満塁本塁打）・猛打賞（縦画面の 320 幅で見出しが重ならない 5 列。サヨナラは幅が足りないので入れない）。どれもゲームが記録した数だけを出す。
// 実在の選手の過去の年（記録から作った年。r.real）は、得点圏・満塁弾・猛打賞の記録がないので「－」。敬遠は数える前の年が「－」。
// 二軍の年度別（fsViews）には出さない（二軍はこれらを数えていない）。
let IBB_SEEN = 0; // 1：敬遠の「－」の年あり　2：途中から数えた年あり　4：実在の年の「－」あり（列を描いた直後の注意に使う）
const IBB_ROW = r => r && !r.tot && r.y != null; // 一軍の年度別の行だけ（二軍の表は r が {}、通算は r.tot）
const ibbReal = r => !!(r && r.real);
const ibbDet = (k, f) => (a, r) => { if (ibbReal(r)) { if (IBB_ROW(r)) IBB_SEEN |= 4; return '－'; } return f(a); };
const IBB_VIEW = { n: 'その他', ibbx: 1, c: [
  ['敬遠', (a, r) => { try { if (IBB_ROW(r)) { if (!ibbHas(a)) IBB_SEEN |= 1; else if (num(a[IBB_G]) < num(a[B.G])) IBB_SEEN |= 2; } } catch (e) { } return ibbN(a); }, 34],
  ['盗塁死', a => num(a[B.CS]), 42],
  ['得点圏', ibbDet('risp', a => num(a[B.RAB]) ? fmtAvg(num(a[B.RH]) / num(a[B.RAB])) : '－'), 46],
  ['満塁弾', ibbDet('gs', a => num(a[B.GS])), 42],
  ['猛打賞', ibbDet('multi', a => num(a[B.MULTI]))]] };
if (!PT_YRV_B.some(v => v && v.ibbx)) PT_YRV_B.push(IBB_VIEW); // 二軍（修正14）・捕手のあと＝いちばん右
{ const _fv = fsViews; fsViews = function () { const V = _fv.apply(this, arguments); return Array.isArray(V) ? V.filter(v => !(v && v.ibbx)) : V; }; }
// 表のすぐ下（海外の成績の前）に注意を書く。列を描いた画面だけ（描いたあとに印を消す）
{
  const _ov = typeof ovsCardRows === 'function' ? ovsCardRows : null;
  ovsCardRows = function (c, sc, N, p, x, y, w) {
    let h = 0; const f = IBB_SEEN; IBB_SEEN = 0;
    try {
      if (f) {
        const L = []; if (f & 1) L.push('※敬遠の「－」は、敬遠を数える前の年です（この版から数えます）。'); if (f & 2) L.push('※途中から敬遠を数えはじめた年は、数えた試合の分だけです。');
        if (f & 4) L.push('※実在の選手の過去の年は、得点圏・満塁弾・猛打賞の記録がないので「－」です。');
        if (f & 7) L.push('※通算は、記録のある年の分だけです。');
        h = 4 + ptText(c, x + 6, y + 4, w - 12, L, { size: 11, lh: 17, color: NU.t3 });
      }
    } catch (e) { console.error('[ibb] note', e); h = 0; }
    try { if (_ov) h += num(_ov.call(this, c, sc, N, p, x, y + h, w)); } catch (e) { console.error('[ibb] ovs', e); }
    IBB_SEEN = 0; return h;
  };
}
// ---- 「打撃の内訳」のタイル（今季・通算など。数える前は「－」） ----
{
  const _dt = psDetailTiles;
  psDetailTiles = function (a, isP) {
    const r = _dt.apply(this, arguments);
    try { if (!isP && Array.isArray(r)) { const i = r.findIndex(t => t && t.lab === '三振'); r.splice(i < 0 ? r.length : i, 0, { lab: '敬遠', val: ibbN(a) }); } } catch (e) { console.error('[ibb] tiles', e); }
    return r;
  };
}
// ---- 記録の「指標」ランキング：打者「選球」に「敬遠」、投手「被打」に「敬遠（与えた）」。数える前の選手は NaN（ランキングに出さない） ----
{
  MT_B.push(['bibb', '敬遠', '選球・スイング', a => ibbHas(a) ? num(a[IBB_I]) : NaN, mI, '敬遠で一塁に歩いた数（申告敬遠・4球の敬遠）', 1]);
  MT_CNT.add('bibb');
  if (typeof pxHas === 'function' && typeof pxv === 'function') { MT_P.push(['pibb', '敬遠（与えた）', '被打・左右', a => pxHas(a) ? pxv(a, 'IBB') : NaN, mI, '敬遠で一塁に歩かせた数', 0]); MT_CNT.add('pibb'); }
}
if (typeof window !== 'undefined') window.__ibb = { has: ibbHas, n: a => (ibbHas(a) ? num(a[IBB_I]) : null), g: a => num(a && a[IBB_G]) };
