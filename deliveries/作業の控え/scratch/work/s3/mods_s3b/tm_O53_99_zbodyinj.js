// =============================================================================================
//  修正48：体の記録（BODY 1.0）の部位ごとの疲れを、故障の判定に直接つなぐ
//  ・これまで：BODY 1.0 は記録と分析だけで、故障はシーズン中の判定（pnRound：毎節・一軍の選手ごとの確率）が、
//    体の状態と関係なく決めていた（故障の名前＝部位も、一覧から同じ確率で選んでいた）。
//  ・この版から（シーズン中の故障の判定 pnRound と、試合中のアクシデント critGame。乱数を引く回数は前と同じ）：
//    1) 故障の起こりやすさ：その選手の部位ごとの疲れ（急性 ai・蓄積 ci、どちらも 0〜100 を 0〜1 にしたもの）から
//         部位の危険度 r = 1 + 6×ai² + 4×ci²   →   選手の倍率 = clamp( いちばん高い部位の r ÷ 基準 , 0.5, 3.5 )
//       を、これまでの確率（耐久・特能・年齢・トレーナーなど）にかける。基準（BDI_K.norm）は、一軍の選手の倍率の平均がほぼ1になる値
//       （リーグ全体の故障の数がおおきく変わらないように、1シーズンの測定から決めた）。体の記録がまだない選手（出場していない）は r=1。
//    2) 故障する部位：故障の一覧の1つ1つを、その名前の部位（BODY 1.0 の部位の決め方と同じ）の危険度 r で重みづけして選ぶ。
//       疲れていない選手（すべての部位で r=1）は、前とまったく同じ選び方・同じ結果になる。
//       ふくらはぎ・首・手の指・病気など、負荷を計算していない部位の故障は重み1のまま。
//       ふつうの故障：前と同じく乱数1回（重みつきの位置で選ぶ）。重い故障：前と同じく乱数を使わない（選手・年・日から決める位置を重みつきで使う）。
//  ・故障したときの体の状態（倍率・選ばれた部位の急性・蓄積）を、体の記録の故障（N.bd.P[id].inj.rk）と出来事に残す。
//    3) 試合中のアクシデント（critGame：公式戦の1試合ごと・出場した選手ごと）の起こりやすさにも、同じ選手の倍率をかける
//       （基準は BDI_K.normG。試合に出た選手は疲れがたまりやすいので、別に測って決めた）。乱数を引く回数は変えない。
//       ただし記事になる故障の名前（crInjury が選手・年・日数から決める）は変えないので、試合中のアクシデントの部位は疲れで重みづけしない。
//  ・基準の値は、1シーズン（種 48・49）の測定で、倍率の平均がほぼ1になるように決めた（シーズン中 1.64、試合中 1.75）。
//  ・変えないもの：国際大会・秋季リーグ・選手モード（自分の選手）の故障、二軍の試合（故障の判定がない）、サッカー。
//  ・window.__BODY_OFF（体の記録を止める）または window.__BODYINJ_OFF のときは、前と同じ判定に戻る。
// =============================================================================================
const BDI_K = Object.freeze({ a: 6, c: 4, norm: 1.64, normG: 1.75, min: 0.5, max: 3.5 });
let BDI_CTX = null;
function bdiOn() { return bdOn() && !(typeof window !== 'undefined' && window.__BODYINJ_OFF); }
// 部位ごとの危険度（10部位）。体の記録がない選手は null
function bdiRisk(N, p) {
  const B = N && N.bd; if (!p || !B || !isObj(B.P)) return null; const rec = B.P[p.id]; if (!rec) return null;
  const ix = bdIdx(bdView(rec, p, bdNowDay(N))), r = new Array(10);
  for (let i = 0; i < 10; i++) { const a = ix.ai[i] / 100, c = ix.ci[i] / 100; r[i] = 1 + BDI_K.a * a * a + BDI_K.c * c * c; }
  return { r, ix };
}
function bdiMulOf(R, nm) { const k = nm || BDI_K.norm; return clamp((R ? Math.max(...R.r) : 1) / k, BDI_K.min, BDI_K.max); }
/* 1) 起こりやすさ：pnRound の確率の式で呼ばれる trInjMul(p) にかける（pnRound の中だけ） */
{
  const _t = trInjMul; trInjMul = function (p) {
    const r = _t.apply(this, arguments);
    try { if (BDI_CTX && bdiOn() && p) { const R = bdiRisk(BDI_CTX.N, p), m = bdiMulOf(R); BDI_CTX.mul[p.id] = [m, R]; BDI_CTX.n++; BDI_CTX.sum += m; BDI_CTX.raw += R ? Math.max(...R.r) : 1; return r * m; } } catch (e) { }
    return r;
  };
}
/* 2) 部位：故障の一覧から、部位の危険度で重みづけして選ぶ */
function bdiPickW(L, R, u) {
  const w = L.map(k => { const part = bdPartOf(k[0]), i = part ? BD_PARTS.indexOf(part) : -1; return R && i >= 0 ? R.r[i] : 1; });
  const tot = w.reduce((s, v) => s + v, 0); let x = u * tot;
  for (let j = 0; j < L.length; j++) { x -= w[j]; if (x < 0) return j; }
  return L.length - 1;
}
{
  const _ip = injPickPN; injPickPN = function (p, big, S) {
    if (!(BDI_CTX && bdiOn() && p)) return _ip.apply(this, arguments);
    try {
      const isP = p.pos === 'P', key = `${p.id}|${S ? S.y : 0}|${S ? num(S.curMd) : 0}`, M = BDI_CTX.mul[p.id], R = M ? M[1] : null;
      let L, j;
      if (big) { L = isP ? INJ_SEV_P : INJ_SEV_F; const h = (hashStr('sev|' + key) >>> 0) % L.length; j = bdiPickW(L, R, (h + 0.5) / L.length); } // 乱数を使わない（前と同じ位置。重みが同じなら前と同じ故障）
      else { L = isP ? INJ_PN_P : INJ_PN_F; j = bdiPickW(L, R, RND()); } // 乱数1回（前の pick と同じ回数。重みが同じなら前と同じ故障）
      const k = injName(L[j], p, key, L), part = bdPartOf(k[0]), i = part ? BD_PARTS.indexOf(part) : -1;
      BDI_CTX.hit[p.id] = { m: M ? Math.round(M[0] * 100) / 100 : null, part: part || null, a: R && i >= 0 ? R.ix.ai[i] : null, c: R && i >= 0 ? R.ix.ci[i] : null, top: R ? BD_PARTS[R.r.indexOf(Math.max(...R.r))] : null };
      return k;
    } catch (e) { console.error('[bdi] pick', e); return _ip.apply(this, arguments); }
  };
}
/* pnRound の間だけ有効にする。故障したときの体の状態を、体の記録の「故障の待ち」に足す（bdInjStart が故障の記録に写す） */
{
  const _pr = pnRound; pnRound = function (g, N, S, r, out) {
    const on = (() => { try { return bdiOn() && N && N.L && N.bd; } catch (e) { return false; } })();
    if (!on) return _pr.apply(this, arguments);
    const ctx = BDI_CTX = { N, mul: {}, hit: {}, n: 0, sum: 0, raw: 0 };
    let res; try { res = _pr.apply(this, arguments); } finally { BDI_CTX = null; }
    try {
      const B = bdStore(N), st = B.bdi = isObj(B.bdi) ? B.bdi : { n: 0, sum: 0, raw: 0, inj: 0 }; st.n += ctx.n; st.sum = Math.round((num(st.sum) + ctx.sum) * 1000) / 1000; st.raw = Math.round((num(st.raw) + ctx.raw) * 1000) / 1000;
      for (const [id, h] of Object.entries(ctx.hit)) { st.inj++; const o = B.pend[id]; if (o) o.rk = h; else B.pend[id] = { src: 'pn', rk: h }; }
    } catch (e) { }
    return res;
  };
}

/* 3) 試合中のアクシデント（critGame：公式戦の1試合ごと、出場した選手ごとに GRND() < 0.0012×球場の倍率）にも、同じ選手の倍率をかける。
   その判定の式で選手ごとに1回だけ呼ばれる pkInjMul(N,S,h,1) を、critGame の間だけ包み、何番目の呼び出しがどの選手かを
   critGame と同じ順番（出場した打者→投手、自分・いない選手・故障中の選手は飛ばす）でたどって決める。乱数を引く回数は変えない。
   基準（BDI_K.normG）は、試合に出た選手の倍率の平均がほぼ1になる値（測定で決めた）。
   ※ 記事になる故障の名前（crInjury が選手・年・日数から決める）は変えない（部位の重みづけはしない）。 */
let BDI_G = null;
{
  const _pk = pkInjMul; pkInjMul = function (N, S, tid, w) {
    const r = _pk.apply(this, arguments);
    try {
      const G = BDI_G; if (!G || tid !== G.h || w !== 1 || N !== G.N) return r;
      while (G.cur < G.ids.length) { const id = G.ids[G.cur++]; if (id === 'ME') continue; const p = N.L.players[id]; if (!p || num(p.inj) > 0) continue;
        const R = bdiRisk(N, p), m = bdiMulOf(R, BDI_K.normG); G.mul[id] = [m, R]; G.n++; G.sum += m; G.raw += R ? Math.max(...R.r) : 1; return r * m; }
    } catch (e) { }
    return r;
  };
}
{
  const _cg = critGame; critGame = function (N, S, h, a, res, md) {
    const on = (() => { try { return bdiOn() && N && N.L && N.bd && res; } catch (e) { return false; } })();
    if (!on) return _cg.apply(this, arguments);
    const G = BDI_G = { N, h, ids: [...Object.keys(res.bl || {}), ...Object.keys(res.pl || {})], cur: 0, mul: {}, n: 0, sum: 0, raw: 0 };
    let out; try { out = _cg.apply(this, arguments); } finally { BDI_G = null; }
    try {
      const B = bdStore(N), st = B.bdiG = isObj(B.bdiG) ? B.bdiG : { n: 0, sum: 0, raw: 0, inj: 0 }; st.n += G.n; st.sum = Math.round((num(st.sum) + G.sum) * 1000) / 1000; st.raw = Math.round((num(st.raw) + G.raw) * 1000) / 1000;
      for (const [id, M] of Object.entries(G.mul)) { const o = B.pend[id]; if (!o || o.src !== 'game' || o.rk) continue; st.inj++;
        const R = M[1], part = o.what ? bdPartOf(o.what) : null, i = part ? BD_PARTS.indexOf(part) : -1;
        o.rk = { m: Math.round(M[0] * 100) / 100, part: part || null, a: R && i >= 0 ? R.ix.ai[i] : null, c: R && i >= 0 ? R.ix.ci[i] : null, top: R ? BD_PARTS[R.r.indexOf(Math.max(...R.r))] : null, g: 1 }; }
    } catch (e) { }
    return out;
  };
}
if (typeof window !== 'undefined') window.__bdi = { K: BDI_K, risk: id => { try { const N = CUR_N; return bdiRisk(N, N.L.players[id]); } catch (e) { return null; } } };
