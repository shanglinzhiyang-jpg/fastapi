# 納品131 版 3 の直し 4（直し 3 の作りなおし）：範囲の率の条件は、選ばないときの通算 f0 のずれ（ばらつき＝選ばない 1 試合の分散×残り）を、
# AI が先の試合で直せる量 a（＝選ぶ力×残り）まで直せるとする：見こみ＝P(|f0−中ほど＋ずれ| ≦ a＋範囲の幅の半分)。残りが 0 に近いと前の形（選ばない分布）になる
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    if n != cnt: print('count', n, '!=', cnt, 'for', old[:120]); sys.exit(1)
    s = s.replace(old, new)
rep("""if (SV(C) >= 3) { m.dzA = Math.sqrt(Math.max(0, vz)) * ek; m.vzS = Math.max(1e-12, vz * vk); } }""",
    """if (SV(C) >= 3) { m.dzA = Math.sqrt(Math.max(0, vz)) * ek; m.vzU = Math.max(1e-12, vz); } }""", 2)
rep("""    m.dzA = pg * Math.sqrt(Math.max(0, vz)) * ek; m.vzS = Math.max(1e-12, pg * (vz * vk + mz * mz) - (pg * mz) * (pg * mz)); return true;""",
    """    m.dzA = pg * Math.sqrt(Math.max(0, vz)) * ek; m.vzU = Math.max(1e-12, pg * (vz + mz * mz) - (pg * mz) * (pg * mz)); return true;""")
rep("""      if (m.dzA != null && c.lo !== -INF && c.hi !== INF) { /* 版 3：範囲の条件は、範囲の中ほどへ、選ぶ力（1 試合 dzA × 残り）の分まで動かせる */ const a = m.R * m.dzA, tg = (c.lo + c.hi) / 2; mean = f0 + Math.max(-a, Math.min(a, tg - f0)); sd = Math.sqrt(m.R * m.vzS); }
      return Math.max(0, ncdf((c.hi - mean) / sd) - ncdf((c.lo - mean) / sd)); }""",
    """      if (m.dzA != null && c.lo !== -INF && c.hi !== INF) { /* 版 3：範囲の条件。選ばないときのずれを、先の試合で直せる量 a（1 試合 dzA × 残り）まで直せる */
        const a = m.R * m.dzA, h = (c.hi - c.lo) / 2, e = f0 - (c.lo + c.hi) / 2, su = Math.sqrt(m.R * m.vzU); return Math.max(0, ncdf((a + h - e) / su) - ncdf((-(a + h) - e) / su)); }
      return Math.max(0, ncdf((c.hi - mean) / sd) - ncdf((c.lo - mean) / sd)); }""")
rep("""      if (m.dzA != null && c.lo !== -INF && c.hi !== INF) {""", """      if (m.dzA != null && m.vzU != null && c.lo !== -INF && c.hi !== INF) {""")
rep(""" *   範囲の率の条件は、先の試合で範囲の中ほどへ選べる（一方の向きに全部かけない）。""",
    """ *   範囲の率の条件は、選ばないときのずれを先の試合で直せる量まで直せるとする（一方の向きに全部かけない）。""")
open(p, 'w', encoding='utf-8').write(s); print('ok', len(s))
