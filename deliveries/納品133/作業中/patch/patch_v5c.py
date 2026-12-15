# 納品133：版 5 の先読みの門（laGate）の直し。版 1〜4 は変えない（SV(C) >= 5 のときだけ）。
# 133-2 の調べ（開発用の B 2002）：先読みの理由「連続」は、候補で連続の長さが違えば動く。一番よい候補が、その連続の条件で
# ほかのどの候補より不利でない（ge の条件：届いた回数が多いか同じで、いまの長さが長いか同じ。le・none の条件：その逆）ときは、
# 先の試合で連続のためにほかの候補が有利になることはないので、連続を理由に先読みしない（記録は skip の 'streak:bestAhead'）。
# 条件の型（連続の向き）と候補の状態だけで決める。特定のセーブ・種・球団・試合番号は見ない。
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
a = ("    let s0 = false; for (let i = 0; i < CC.length; i++) { const c = CC[i]; if (c.tier > 1 || c.kind !== 'streak' || !c.inW[gi] || !pend(i)) continue; const ss = new Set(cands.map(x => this._cmpStep(c, C.st[i], x.f[i], x.GR).s)); if (ss.size > 1) { s0 = true; if (open(i)) { why.push('streak'); break; } } }\n"
     "    if (s0 && !why.includes('streak')) skip.push('streak:settled');")
b = ("    let s0 = false, sAhead = false; for (let i = 0; i < CC.length; i++) { const c = CC[i]; if (c.tier > 1 || c.kind !== 'streak' || !c.inW[gi] || !pend(i)) continue; const ss = new Set(cands.map(x => this._cmpStep(c, C.st[i], x.f[i], x.GR).s)); if (ss.size > 1) { s0 = true; if (open(i)) {\n"
     "      if (SV(C) >= 5) { /* 版 5（納品133）：一番よい候補が、この連続の条件でほかのどの候補より不利でなければ、連続を理由に先読みしない */\n"
     "        const o = cands.map(x => this._cmpStep(c, C.st[i], x.f[i], x.GR)), w = (p, q) => c.avoid ? (p.occ < q.occ || (p.occ === q.occ && p.s < q.s)) : (p.occ > q.occ || (p.occ === q.occ && p.s > q.s));\n"
     "        if (!o.slice(1).some(q => w(q, o[0]))) { sAhead = true; continue; } }\n"
     "      why.push('streak'); break; } } }\n"
     "    if (s0 && !why.includes('streak')) skip.push(sAhead ? 'streak:bestAhead' : 'streak:settled');")
n = s.count(a)
if n != 1: raise SystemExit(f'置きかえ元が {n} 個')
s = s.replace(a, b); open(p, 'w', encoding='utf-8').write(s); print('ok v5c')
