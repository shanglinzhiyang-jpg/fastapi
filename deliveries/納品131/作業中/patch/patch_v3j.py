# 納品131 直し 10：1 つ抜きの見積もり（直し 2）は、段の見こみが上がりうる分（1 − いまの値）を上限にする
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
old = "if (vs.length >= 2) { vs.sort((a, b) => b - a); eiJ[t] = Math.max(0, vs[0] - vs[1]) / nC; } }"
new = "if (vs.length >= 2) { vs.sort((a, b) => b - a); eiJ[t] = Math.max(0, Math.min(vs[0] - vs[1], 1 - Math.max(vs[0], bp[t]))) / nC; } } /* 直し 10：段の見こみは 1 をこえないので、改善の見積もりは 1 −（いまの値）までにする（達成ずみの段で探しつづけない） */"
assert s.count(old) == 1, 'pattern'
s = s.replace(old, new); open(p, 'w', encoding='utf-8').write(s); print('ok')
