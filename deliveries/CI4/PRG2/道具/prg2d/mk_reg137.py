#!/usr/bin/env python3
# 全体の回帰試験 r137（PRG2 PRG-2.3 の版 O57zh4e・headless172e。計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md の P14）の台本を作る。
# r136 の台本（run.sh・p61.sh・go.sh）の写しで、コメントでない行の「r136」「O57zh4b」「headless172b」だけを置きかえる（試験の中身・引数・時間の上限は同じ）。
# r136 はもう終わっている（R136-DONE）。r137 はすぐに始める（重い試験は run.sh・p61.sh の中で heavy.sh が順を決める）。
# 比べる相手は r136（前の PRG2 の版 O57zh4b）と r135（土台 O57zh3f）。書いた時刻はファイルの保存の時刻を見ること。
import os, sys
S = '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad'
SRC, D = S + '/out/r136', S + '/out/r137'
if os.path.exists(D): sys.exit('すでにある：' + D)
for need in (S + '/out/dot-npb.O57zh4e.html', S + '/headless172e/engine.js'):
    if not os.path.exists(need): sys.exit('無い：' + need)
def sub(text):
    out = []
    for line in text.split('\n'):
        if not line.lstrip().startswith('#'):
            line = line.replace('r136', 'r137').replace('O57zh4b', 'O57zh4e').replace('headless172b', 'headless172e')
        out.append(line)
    return '\n'.join(out)
os.makedirs(D)
for f in ('run.sh', 'p61.sh', 'go.sh'):
    t = sub(open(f'{SRC}/{f}', encoding='utf-8').read())
    if f == 'run.sh':
        L = t.split('\n'); L.insert(4, '# r137：PRG2 PRG-2.3 の版 O57zh4e・headless172e（配球の理由の辞書 prg2-d2.4。表示の層だけ）の全体の回帰試験。r136（O57zh4b）・r135（O57zh3f）と比べる。台本は r136 の写しで、命令の行の版の名前・出力の場所だけを置きかえた（work/mk_reg137.py。下の注は前の回のまま）。'); t = '\n'.join(L)
    open(f'{D}/{f}', 'w', encoding='utf-8').write(t)
w = '''#!/bin/bash
# r137 を始める（r136 はもう終わっている。work/mk_reg137.py で作った）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
grep -q "R136-DONE" $S/out/r136/wait_go.out 2>/dev/null || { echo "R136 not done"; exit 1; }
echo "r137 start $(date +%T)"; bash $S/out/r137/go.sh; echo "R137-DONE $(date +%T)"
'''
open(f'{D}/wait_go.sh', 'w', encoding='utf-8').write(w)
print('made', D)
