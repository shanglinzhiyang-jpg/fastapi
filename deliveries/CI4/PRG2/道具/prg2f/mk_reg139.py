#!/usr/bin/env python3
# 全体の回帰試験 r139（PRG2 PRG-2.5 の版 O57zh4h・headless172h。計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md の P14・§10 D46）の台本を作る。
# r138 の台本（run.sh・p61.sh・go.sh）の写しで、コメントでない行の「r138」「O57zh4g」「headless172g」だけを置きかえる（試験の中身・引数・時間の上限は同じ）。mk_reg138.py（道具/prg2e）の写し。
# r138 の終わり（R138-DONE）を待ってから始める（wait_go.sh が待つ）。比べる相手は r138（前の PRG2 の版 O57zh4g）と r135（土台 O57zh3f）。書いた時刻はファイルの保存の時刻（git の commit）を見ること。
import os, sys
S = '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad'
SRC, D = S + '/out/r138', S + '/out/r139'
if os.path.exists(D): sys.exit('すでにある：' + D)
for need in (S + '/out/dot-npb.O57zh4h.html', S + '/headless172h/engine.js'):
    if not os.path.exists(need): sys.exit('無い：' + need)
def sub(text):
    out = []
    for line in text.split('\n'):
        if not line.lstrip().startswith('#'):
            line = line.replace('r138', 'r139').replace('O57zh4g', 'O57zh4h').replace('headless172g', 'headless172h')
        out.append(line)
    return '\n'.join(out)
os.makedirs(D)
for f in ('run.sh', 'p61.sh', 'go.sh'):
    t = sub(open(f'{SRC}/{f}', encoding='utf-8').read())
    if f == 'run.sh':
        L = t.split('\n'); L.insert(4, '# r139：PRG2 PRG-2.5 の版 O57zh4h・headless172h（配球の理由の辞書 prg2-d2.7。表示の層だけ）の全体の回帰試験。r138（O57zh4g）・r135（O57zh3f）と比べる。台本は r138 の写しで、命令の行の版の名前・出力の場所だけを置きかえた'); t = '\n'.join(L)
    open(f'{D}/{f}', 'w', encoding='utf-8').write(t)
w = '''#!/bin/bash
# r139 を始める（r138 の終わりを待つ。道具/prg2f/mk_reg139.py で作った）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
until grep -q "R138-DONE" $S/out/r138/wait_go.out 2>/dev/null; do sleep 30; done
echo "r139 start $(date +%T)"; bash $S/out/r139/go.sh; echo "R139-DONE $(date +%T)"
'''
open(f'{D}/wait_go.sh', 'w', encoding='utf-8').write(w)
print('made', D)
