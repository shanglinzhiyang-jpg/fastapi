# 納品131 直し 9：けがの見こみ（state）は、条件の見こみ（Φ）を下げる向きにだけ使う（上げる向きには使わない）
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
old = "let mw = 0; if (GR.injR && c.player && GR.injR[c.player] > 0) for (let g = gi + 1; g <= Math.min(c.inW.length - 1, gi + GR.injR[c.player]); g++) if (c.inW[g]) mw++; const R2 = Math.max(0, R - mw - cs); p = R2 < R ? Math.max(1e-6, this._cmpPhiR(c, MD.M[i], st1, i, R2)) : this._cmpPhi(c, MD.M[i], st1, i); }"
new = "let mw = 0; if (GR.injR && c.player && GR.injR[c.player] > 0) for (let g = gi + 1; g <= Math.min(c.inW.length - 1, gi + GR.injR[c.player]); g++) if (c.inW[g]) mw++; const R1 = Math.max(0, R - cs), R2 = Math.max(0, R - mw - cs); p = R1 < R ? Math.max(1e-6, this._cmpPhiR(c, MD.M[i], st1, i, R1)) : this._cmpPhi(c, MD.M[i], st1, i); if (R2 < R1) p = Math.min(p, Math.max(1e-6, this._cmpPhiR(c, MD.M[i], st1, i, R2))); } /* 直し 9：けがで休む見こみは、見こみを下げる向きにだけ使う（けがは確かには分からない。条件の選手のけがで「出ない」条件を満たしにいく選び方をしない） */"
assert s.count(old) == 1, 'pattern'
s = s.replace(old, new); open(p, 'w', encoding='utf-8').write(s); print('ok')
