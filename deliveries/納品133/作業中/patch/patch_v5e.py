# 納品133：版 5 の部品の既定（ASCD5）を、採用の決め方（設計と合格基準 5.）の結果にする。版 1〜4 は変えない。
# 調整用 80 組の結果（調べ_133-1.md 8.）：関門（5.1）はどの組み合わせも B 2002 の E≦C を満たせず通らない → 5.3 に従い
# HARD+HIGH の数（どれも 79）、次に E の合計で選ぶ。G5c（全部入り）と G5c−modes がどちらも 18,153 で同じ（80 組すべてで台帳が同じ。
# modes は判断を一度も変えなかった）。同点は 5.2 の「要らない部品は入れない方を選ぶ」に合わせて modes を切る。
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
a = "const ASCD5 = { laGate: true, defer: true, dep: true, modes: true, stage: true };"
b = "const ASCD5 = { laGate: true, defer: true, dep: true, modes: false, stage: true };"
n = s.count(a)
if n != 1: raise SystemExit(f'置きかえ元が {n} 個')
s = s.replace(a, b); open(p, 'w', encoding='utf-8').write(s); print('ok v5e')
