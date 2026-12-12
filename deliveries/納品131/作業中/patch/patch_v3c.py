# 納品131 版 3 の直し 3（開発用データ C）：範囲の率の条件（下と上の両方がある）で、先の試合の「選ぶ力」を一方の向きに全部かけていた。
# AI は範囲の中ほどをねらって選ぶので、版 3 では「選ばないときの見こみ f0 から、範囲の中ほどへ、選ぶ力の分まで動かせる」とする。版 1・2 は変えない
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    if n != cnt: print('count', n, '!=', cnt, 'for', old[:120]); sys.exit(1)
    s = s.replace(old, new)
rep("""m.dz = dir * Math.sqrt(Math.max(0, vz)) * ek; m.vz = Math.max(1e-12, vz * (dir ? vk : 1)); m.dir = dir; }""",
    """m.dz = dir * Math.sqrt(Math.max(0, vz)) * ek; m.vz = Math.max(1e-12, vz * (dir ? vk : 1)); m.dir = dir; if (SV(C) >= 3) { m.dzA = Math.sqrt(Math.max(0, vz)) * ek; m.vzS = Math.max(1e-12, vz * vk); } }""", 2)
rep("""    m.dz = pg * dz1; m.vz = Math.max(1e-12, pg * (vs + e1 * e1) - (pg * e1) * (pg * e1)); m.dir = dir; return true;""",
    """    m.dz = pg * dz1; m.vz = Math.max(1e-12, pg * (vs + e1 * e1) - (pg * e1) * (pg * e1)); m.dir = dir;
    m.dzA = pg * Math.sqrt(Math.max(0, vz)) * ek; m.vzS = Math.max(1e-12, pg * (vz * vk + mz * mz) - (pg * mz) * (pg * mz)); return true;""")
rep("""const mean = f0 + m.R * m.dz, sd = Math.sqrt(m.R * m.vz);
      return Math.max(0, ncdf((c.hi - mean) / sd) - ncdf((c.lo - mean) / sd)); }""",
    """let mean = f0 + m.R * m.dz, sd = Math.sqrt(m.R * m.vz);
      if (m.dzA != null && c.lo !== -INF && c.hi !== INF) { /* 版 3：範囲の条件は、範囲の中ほどへ、選ぶ力（1 試合 dzA × 残り）の分まで動かせる */ const a = m.R * m.dzA, tg = (c.lo + c.hi) / 2; mean = f0 + Math.max(-a, Math.min(a, tg - f0)); sd = Math.sqrt(m.R * m.vzS); }
      return Math.max(0, ncdf((c.hi - mean) / sd) - ncdf((c.lo - mean) / sd)); }""")
rep(""" * 納品131 の直し（開発用データ C で見つけた 2 点、版 3 だけ）：選手の率の条件は出る確率×出た試行の分布（_cmpRateP）・EI にいまの試合の 1 つ抜きの見積もり。""",
    """ * 納品131 の直し（開発用データ C で見つけた 3 点、版 3 だけ）：選手の率の条件は出る確率×出た試行の分布（_cmpRateP）・EI にいまの試合の 1 つ抜きの見積もり・
 *   範囲の率の条件は、先の試合で範囲の中ほどへ選べる（一方の向きに全部かけない）。""")
open(p, 'w', encoding='utf-8').write(s); print('ok', len(s))
