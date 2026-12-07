// ---------------------------------------------------------------------------------------------
// 修正46：捕手の要求球を、公式戦の全投球で数える（投手・打者の画面＝修正41 と同じ考え方）
//  ・これまで：AI戦略の捕手の画面「主な配球イメージ（要求）」は、捕手リードAI 1035 FINAL が画面のためにとっておく直近の試合の記録
//    （保存中の試合：自分のチームの直近3試合・各600球まで）から描いていた。そのため、ほかの球団の捕手や、前の試合の要求は数に入らなかった。
//  ・この版から：公式戦のすべての投球で、受けている捕手ごとに「捕手の要求球」（球種・コース）を数える（その年の記録 N.hrp.pc の cq）。
//    要求球の決め方は 1035 FINAL の一球の記録（req）と同じ式（1035 FINAL のコードは変えない。一球の記録を作る処理 finalCommit のあとで読むだけ）。
//    1035 FINAL が動いていない投球は、捕手の最初のサイン（d.initial）を要求球とする。どちらもないときは「要求の記録なし」に数える。
//    あわせて「要求どおりに投げた球」（実投球の球種とコースが要求と同じ）も数える。数えるだけで、試合の進み方・乱数は変えない。
//  ・AI戦略の捕手の画面：要求球の球種構成・要求のコース（球種ごとの重ね描き）・球種別の要求数と要求どおりの割合を、その年の公式戦の全投球から描く。年を選べる。
//  ・記録の形（年ごと・捕手ごと）：{ n: 要求の数, t: {球種: 数}, z: [13区画], tz: {球種: [13区画]}, ok: 要求どおりの数, okt: {球種: 数}, x: 要求の記録なし }
// ---------------------------------------------------------------------------------------------
const PQC_REQ = new WeakMap();
/* 一球の記録のあと：1035 FINAL の req と同じ式で、この球の要求球をとっておく */
{
  const _fc = finalCommit; finalCommit = function (st, q, d, ret, policy, before) {
    const r = _fc.apply(this, arguments);
    try {
      if (q && d) {
        const au = d.audit, special = q.ibb || (policy && policy.manualBall), T = st && st.pitcher && st.pitcher.targets;
        let req = null;
        if (special) req = d.initial ? [d.initial.t, d.initial.z] : null;
        else if (au && T && T[au.requested]) req = [T[au.requested].t, T[au.requested].z];
        else if (d.initial) req = [d.initial.t, d.initial.z];
        if (req) PQC_REQ.set(q, req);
      }
    } catch (e) { }
    return r;
  };
}
function pqcStore(Y) { return isObj(Y.cq) ? Y.cq : (Y.cq = {}); }
/* 1球ごと（公式戦だけ）：捕手の要求球 */
{
  const _p = hrpPitch; hrpPitch = function (ctx, pid, cid, q, c0, bid, info, r, d) {
    const ret = _p.apply(this, arguments);
    try {
      const N = ctx && ctx.N, S = ctx && ctx.S; if (!N || !S || !q || !pid || !cid || !hrpKindR()) return ret;
      const Y = pqYear(N, S), M = pqcStore(Y);
      if (!Y.cqOn) Y.cqOn = { day: typeof TM_CUR !== 'undefined' && TM_CUR && TM_CUR.day != null ? TM_CUR.day : null, part: num(Y.c && Y.c[cid]) > 1 || num(S.done) > 0 ? 1 : 0 };
      const a = M[cid] || (M[cid] = { n: 0, t: {}, z: new Array(13).fill(0), tz: {}, ok: 0, okt: {}, x: 0 });
      let req = PQC_REQ.get(q); if (!req && d && d.initial) req = [d.initial.t, d.initial.z];
      if (!req || !req[0]) { a.x++; return ret; }
      const t = String(req[0]), z = req[1]; a.n++; a.t[t] = (a.t[t] || 0) + 1;
      if (Number.isInteger(z) && z >= 0 && z < 13) { a.z[z]++; const tz = a.tz[t] || (a.tz[t] = new Array(13).fill(0)); tz[z]++; }
      if (q.t === t && q.z === z) { a.ok++; a.okt[t] = (a.okt[t] || 0) + 1; }
    } catch (e) { }
    return ret;
  };
}
// ---- 集計 ----
function pqcOf(N, y, cid) {
  const Y = hrpStore(N).pc[String(y)]; if (!Y) return null; const a = isObj(Y.cq) ? Y.cq[cid] : null;
  return { y, a: a || null, n: a ? num(a.n) : 0, recv: num(Y.c && Y.c[cid]), on: Y.cqOn || null, old: !!Y.old };
}
function pqcYears(N, cid) { return pqYears(N, Y => isObj(Y.cq) && Y.cq[cid] && (num(Y.cq[cid].n) > 0 || num(Y.cq[cid].x) > 0)); }
// ---- AI戦略の捕手の画面（投手・打者は修正41 のまま） ----
{
  const _ch = aiuiCharts; aiuiCharts = function (N, P, p, role, x, compact) {
    if (role !== 'c') return _ch.apply(this, arguments);
    try {
      aiuiH(P, 'リード傾向（型と習熟から見た目安）', null); aiuiRadar(P, AIUI_LEAD_AX, aiuiLeadVals(x), 5);
      const box = aiuiE('div', 'pq-box', P); pqcDraw(N, box, p, null); return;
    } catch (e) { console.error('[pqc] charts', e); }
    return _ch.apply(this, arguments);
  };
}
function pqcDraw(N, box, p, yPick) {
  box.replaceChildren(); const y0 = num(N.S && N.S.y), ys = pqcYears(N, p.id);
  const y = yPick != null ? yPick : (ys.includes(y0) || !ys.length ? y0 : ys[0]), R = pqcOf(N, y, p.id) || { y, a: null, n: 0, recv: 0, on: null };
  if (ys.length > 1 || (ys.length && ys[0] !== y0)) {
    const lab = aiuiE('label', 'aiui-field pq-year', box, '年 '), sel = aiuiE('select', null, lab);
    for (const v of [...new Set([y0, ...ys])].sort((a, b) => b - a)) { const o = aiuiE('option', null, sel, `${v}年`); o.value = String(v); }
    sel.value = String(y); sel.onchange = () => pqcDraw(N, box, p, +sel.value);
  }
  const a = R.a || { t: {}, z: new Array(13).fill(0), tz: {}, ok: 0, okt: {}, x: 0 }, parts = aiuiTop5(Object.entries(a.t).sort((u, v) => v[1] - u[1]));
  aiuiH(box, R.n ? `要求球の球種（${y}年の公式戦・記録した${R.n.toLocaleString()}球）` : '要求球の球種', null); const g = aiuiE('div', 'aiui-zrow', box);
  if (R.n) { aiuiDonut(g, parts, R.n.toLocaleString() + '球'); aiuiLegend(g, parts); } else aiuiE('p', 'aiui-note', g, `${y}年の公式戦で、この捕手の要求の記録はまだありません。`);
  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  aiuiH(box, `主な配球イメージ（要求のコース・${y}年の公式戦・記録した${pqZsum(a.z).toLocaleString()}球）`, null); const g2 = aiuiE('div', 'aiui-zrow pq-zone', box);
  aiuiZoneCanvas(g2, new Array(13).fill(0), { w: 150, h: 170, layers: parts.filter(q => q[0] !== 'other').map(([t]) => [hex(aiuiPc(t)), (a.tz[t] || new Array(13).fill(0)).slice()]) });
  if (R.n) aiuiLegend(g2, parts);
  aiuiH(box, `球種別の要求（${y}年の公式戦）`, null);
  const ts = Object.keys(a.t).sort((u, v) => num(a.t[v]) - num(a.t[u]));
  if (ts.length) {
    const rows = ts.map(t => [`<i style="background:${aiuiPc(t)}"></i>${aiuiPt(t)}`, num(a.t[t]).toLocaleString(), aiuiF(num(a.t[t]), R.n), aiuiF(num(a.okt[t]), num(a.t[t]))]);
    rows.push(['<b>合計</b>', R.n.toLocaleString(), R.n ? '100%' : '—', aiuiF(num(a.ok), R.n)]);
    const T = aiuiTbl(box, ['球種', '要求', '割合', '要求どおり'], rows, true); T.classList.add('pq-tbl');
    aiuiE('p', 'aiui-note', box, '要求：この捕手が受けた公式戦の投球で、捕手リードAIの「捕手の要求球」（AI戦略の一球の記録の「捕手の要求」と同じ）。要求どおり：実際の投球の球種とコースが、要求と同じだった割合。');
  } else aiuiE('p', 'aiui-note', box, `${y}年の公式戦の、球種別の要求の記録はまだありません。`);
  if (num(a.x) > 0) aiuiE('p', 'aiui-note', box, `要求の記録がない投球が${num(a.x).toLocaleString()}球あります（数に入れていません）。`);
  if (R.on && R.on.part) aiuiE('p', 'aiui-note', box, `${y}年の要求球は、この版にした日${R.on.day != null && typeof tmDayLabel === 'function' ? `（${tmDayLabel(R.on.day)}）` : ''}からの記録です（それより前の投球は入っていません）。`);
}
if (typeof window !== 'undefined') window.__pqc = { of: (y, cid) => { try { return pqcOf(CUR_N, y, cid); } catch (e) { return null; } } };
