# 納品131 版 3 の直し（開発用データ C で見つけた 2 点。版 1・2 は変えない）
#  1) 率の条件（選手あり）：モデルが「その選手が毎試合出る」と見ていた。見本に、その選手が出た試合の試行が多く入るため（その試合で多く試す）。
#     版 3 では、数の条件（版 2）と同じく「出る確率 pg × 出た試行の分布」で、平均・選ぶ力・ばらつきを作る。
#  2) EI：いまの試合の試行だけから EI を見ると、一番よい試行を超える見本がないので 0 になる（同じ見本で一番を選び、同じ見本で改善を見る偏り）。
#     版 3 では、いまの試合の試行の「1 つ抜き」の見積もり（(1 番目 − 2 番目) ÷ 試行の数）も計算し、大きいほうを使う。
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    if n != cnt: print('count', n, '!=', cnt, 'for', old[:120]); sys.exit(1)
    s = s.replace(old, new)
# 1) モデル：率の条件の新しい枝（版 3・選手あり・出た試行が 2 つ以上）
rep("""      else if (c.kind === 'rate' && W3) { /* 版 3：重みつき */""",
    """      else if (c.kind === 'rate' && SV(C) >= 3 && this._cmpRateP(C, c, i, pool, W3, m, gi, kc)) { /* 版 3：選手の率の条件は「出る確率 × 出た試行の分布」（下の _cmpRateP） */ }
      else if (c.kind === 'rate' && W3) { /* 版 3：重みつき */""")
rep("""  /* 版 3：条件 i の見本の重み（級内相関）。recs（値のある試行）と、出た試行（pt=1）の 2 つ */""",
    """  /* 版 3：選手の率の条件のモデル。版 2 は見本の全部の平均を 1 試合の値にしていたので、その選手が出た試合の試行が多いと「毎試合出る」と見ていた
     （例：先発投手の防御率。先発の試合で多く試すと、見本の 8 割が先発の試合になり、先の 20 試合で毎回選べると見て、選ぶ力が大きすぎた）。
     版 3 は、出る確率 pg（いまのシーズンの試合数 ÷ チームの試合数）と、出た試行（pt=1）だけの分布から作る：
     平均＝pg×出たときの平均、選ぶ力（1 試合あたりの動き）＝pg×出たときの動き、ばらつき＝出る・出ないの混ぜたもの。出た試行が 2 つ未満なら前の作り方 */
  P._cmpRateP = function (C, c, i, pool, W3, m, gi, kc) {
    const pg = c.player && c.type !== 'usage' && C.cur && C.cur.pg ? C.cur.pg[i] : null; if (pg == null) return false;
    const R1 = pool.filter(r => r.pt && r.pt[i] === 1 && r.f[i] != null); if (R1.length < 2) return false;
    const w = W3 && W3.w1 ? W3.w1 : R1.map(() => 1), neff = W3 && W3.w1 ? W3.n1 : R1.length; let Ws = 0; for (const x of w) Ws += x; if (!(Ws > 0)) return false;
    const dim = c.parts.length * 2, mu1 = new Array(dim).fill(0); R1.forEach((r, k) => { for (let j = 0; j < dim; j++) mu1[j] += w[k] * num(r.f[i][j]) / Ws; });
    const mu = mu1.map(v => v * pg); m.mu = mu; m.pgR = pg; m.n1 = R1.length; if (W3) { m.rho = W3.rho1; m.wsum = W3.n1; }
    const T = []; for (let j = 0; j < dim; j++) T.push((j % 2 === 0 ? C.st[i].n[j >> 1] : C.st[i].d[j >> 1]) + mu[j] * c.restFrom[gi]);
    const g = new Array(dim).fill(0); let ok = true; for (let j = 0; j < c.parts.length; j++) { const sc = c.parts[j][2], n = T[2 * j], d = T[2 * j + 1]; if (!(d > 0)) { ok = false; break; } g[2 * j] = sc / d; g[2 * j + 1] = -sc * n / (d * d); }
    m.ok = ok && neff > 1; if (!m.ok) return true;
    const z = R1.map(r => g.reduce((a, gj, j) => a + gj * num(r.f[i][j]), 0)); let mz = 0; z.forEach((x, k) => { mz += w[k] * x; }); mz /= Ws; let vz = 0; z.forEach((x, k) => { vz += w[k] * (x - mz) * (x - mz); }); vz = vz / Ws * neff / (neff - 1);
    const fT = rateVal(c, T.filter((_, j) => j % 2 === 0), T.filter((_, j) => j % 2 === 1)); const dir = c.hi === INF ? 1 : c.lo === -INF ? -1 : (fT < c.lo ? 1 : fT > c.hi ? -1 : 0); const [ek, vk] = ekv(kc);
    const dz1 = dir * Math.sqrt(Math.max(0, vz)) * ek, vs = vz * (dir ? vk : 1), e1 = mz + dz1;
    m.dz = pg * dz1; m.vz = Math.max(1e-12, pg * (vs + e1 * e1) - (pg * e1) * (pg * e1)); m.dir = dir; return true;
  };
  /* 版 3：条件 i の見本の重み（級内相関）。recs（値のある試行）と、出た試行（pt=1）の 2 つ */""")
# 2) EI：1 つ抜きの見積もり
rep("""    return eiS.map((v, t) => Math.max(v, eiA[t] * (comp[t] + 0.5) / (n + 1)));
  };""",
    """    /* 版 3：いまの試合の試行の 1 つ抜きの見積もり。段 t で、上の段を幅 TAU より悪くしない試行の値を大きい順に v1≧v2… とすると、もう 1 回の改善の期待値≒(v1−v2)÷（いまの試合の試行の数）。
       見本から一番を選び、同じ見本で改善を見ると 0 になる偏りを直す（いまの試合の見本が多いときに大事） */
    const eiJ = [0, 0, 0, 0]; if (SV(C) >= 3) { const cv = []; for (const x of S0.cur.values()) if (x.adm) cv.push(x); const nC = S0.cur.size;
      if (cv.length >= 2) for (let t = 0; t < 4; t++) { const vs = []; for (const x of cv) { let okU = true; for (let u = 0; u < t && u < 3; u++) if (Math.round(x.s[u] / TAU[u]) < bq[u]) { okU = false; break; } if (okU) vs.push(Math.exp(x.s[t])); } if (vs.length >= 2) { vs.sort((a, b) => b - a); eiJ[t] = Math.max(0, vs[0] - vs[1]) / nC; } }
      C.cur.eiJ = eiJ.map(v => +v.toPrecision(4)); }
    return eiS.map((v, t) => Math.max(v, eiA[t] * (comp[t] + 0.5) / (n + 1), eiJ[t]));
  };""")
# 見出しの説明に追記
rep(""" * 納品131：版 3（searchVersion: 3）＝""", """ * 納品131 の直し（開発用データ C で見つけた 2 点、版 3 だけ）：選手の率の条件は出る確率×出た試行の分布（_cmpRateP）・EI にいまの試合の 1 つ抜きの見積もり。
 * 納品131：版 3（searchVersion: 3）＝""")
open(p, 'w', encoding='utf-8').write(s); print('ok', len(s))
