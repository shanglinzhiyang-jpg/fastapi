#!/usr/bin/env python3
# PRG2 の各段の全体の回帰試験 r131（PRG-0）・r132（PRG-1）の台本を作る。本体B の mk_reg130.py の写しで、RUNS と最初の待ち（r125）だけを変えた。
# r131 は r125 が終わってから、r132 は r131 が終わってから始まる（wait_go.sh を nohup で起こす）。書いた時刻はファイルの保存の時刻を見ること。
# コメントでない行の「r115」「O57zf3」「headless152w」だけを置きかえる（試験の中身・引数・時間の上限は同じ）。
# 版の並びは一列（各回は前の回と比べる）：O57zf3(r115) → zf4 → zf5 → zf6 → zf7 → zf8 → zf9 → zg1 → zg2。
# 足したこと：go.sh の終わりに、その回の出力のサブフォルダの作業用の大きなファイルを gz_reg.py で縮める
#   （比べ regcmp.py の項目は減らないことを r108 と r111 の比べなおしで確かめた：同じ 820・変わった 0、結果の JSON は場所の文字だけちがう）。
# 書いた時刻はファイルの保存の時刻を見ること。
import os, re, sys
S = '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad'
RUNS = [
    (131, 'O57zh2a', 'headless170a', 'PRG2 PRG-0（配球の理由の層 zzci4r・辞書 prg2-d0。新しい文面 0。PRG-T P14。r130〔土台 O57zh1〕と比べる）'),
    (132, 'O57zh3b', 'headless171b', 'PRG2 PRG-1（辞書 prg2-d1・登録 1,564。PRG-T P14。r131〔土台 O57zh2a〕と比べる）'),
]
SRC = S + '/out/r115'
def sub(text, n, ver, hd):
    out = []
    for line in text.split('\n'):
        if not line.lstrip().startswith('#'):
            line = line.replace('r115', 'r%d' % n).replace('O57zf3', ver).replace('headless152w', hd)
        out.append(line)
    return '\n'.join(out)
prev = 125   # r116〜r125（再開した回帰試験）のあとに足す（計画 §8：先回しはしない）
for n, ver, hd, what in RUNS:
    d = '%s/out/r%d' % (S, n)
    if os.path.exists(d):
        sys.exit('すでにある：' + d)
for n, ver, hd, what in RUNS:
    d = '%s/out/r%d' % (S, n)
    os.makedirs(d)
    run = open(SRC + '/run.sh', encoding='utf-8').read()
    run = sub(run, n, ver, hd)
    lines = run.split('\n')
    lines.insert(3, '# r%d：%s の版 %s・%s の全体の回帰試験。r%d と比べる。台本は r115 の写しで、命令の行の版の名前・出力の場所だけを置きかえた（work/mk_reg116.py。下の注は前の回のまま）。書いた時刻はファイルの保存の時刻を見ること。' % (n, what, ver, hd, prev))
    open(d + '/run.sh', 'w', encoding='utf-8').write('\n'.join(lines))
    p61 = sub(open(SRC + '/p61.sh', encoding='utf-8').read(), n, ver, hd)
    open(d + '/p61.sh', 'w', encoding='utf-8').write(p61)
    go = sub(open(SRC + '/go.sh', encoding='utf-8').read(), n, ver, hd).rstrip('\n')
    go += '\n# 終わったら、出力のサブフォルダの作業用の大きなファイルを縮める（ディスクの空きのため。消さない。gunzip でもどる）\n'
    go += 'python3 -I $S/work/gz_reg.py $S/out/r%d >> $S/out/r%d/started.txt 2>&1\n' % (n, n)
    open(d + '/go.sh', 'w', encoding='utf-8').write(go)
    wg = '''#!/bin/bash
# r{n} の開始を待つ：r{p} が終わってから始める（work/mk_reg116.py で作った）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
echo "==> wait R{p}-DONE $(date +%T)"
ok() {{ grep -q "R{p}-DONE" $S/out/r{p}/wait_go.out 2>/dev/null; }}
for i in $(seq 1 40000); do ok && break; grep -q "WAIT_TIMEOUT" $S/out/r{p}/wait_go.out 2>/dev/null && {{ echo "WAIT_TIMEOUT r{p}"; exit 1; }}; sleep 30; done
ok || {{ echo "WAIT_TIMEOUT"; exit 1; }}
echo "r{n} start $(date +%T)"; bash $S/out/r{n}/go.sh; echo "R{n}-DONE $(date +%T)"
'''.format(n=n, p=prev)
    open(d + '/wait_go.sh', 'w', encoding='utf-8').write(wg)
    print('made r%d %s %s (wait r%d)' % (n, ver, hd, prev))
    prev = n
