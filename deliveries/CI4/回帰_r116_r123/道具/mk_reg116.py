#!/usr/bin/env python3
# 全体の回帰試験 r116〜r123 の台本を作る。r115 の台本（run.sh・p61.sh・go.sh・wait_go.sh）の写しで、
# コメントでない行の「r115」「O57zf3」「headless152w」だけを置きかえる（試験の中身・引数・時間の上限は同じ）。
# 版の並びは一列（各回は前の回と比べる）：O57zf3(r115) → zf4 → zf5 → zf6 → zf7 → zf8 → zf9 → zg1 → zg2。
# 足したこと：go.sh の終わりに、その回の出力のサブフォルダの作業用の大きなファイルを gz_reg.py で縮める
#   （比べ regcmp.py の項目は減らないことを r108 と r111 の比べなおしで確かめた：同じ 820・変わった 0、結果の JSON は場所の文字だけちがう）。
# 書いた時刻はファイルの保存の時刻を見ること。
import os, re, sys
S = '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad'
RUNS = [
    (116, 'O57zf4', 'headless152x', 'CI4 第2段.2c-2（分析タブの表の左の列の幅。計画 deliveries/CI4/第2段.2c2）'),
    (117, 'O57zf5', 'headless152y', 'CI4 第3段.1（全試合の一球の記録に合意・最初のサイン・首振り・出どころを足す。S3-T10）'),
    (118, 'O57zf6', 'headless152z', 'CI4 本体A-4（本体A-2 の審査の軽い指摘などの直し。A4-T11）'),
    (119, 'O57zf7', 'headless153', '修正28-2（長い故障名の折り返し。W-T7）'),
    (120, 'O57zf8', 'headless154', 'CI4 第2段.2c-3（分析タブの表の案内と止める列。M-T7）'),
    (121, 'O57zf9', 'headless155', '修正51-2（試合采配の一球の記録・被本塁打の記録に試合ID・球団・日。T9）'),
    (122, 'O57zg1', 'headless156', 'CI4 本体B-1（shadow の評価の係数 ci4s-v1。B1 の回帰）'),
    (123, 'O57zg2', 'headless157', 'CI4 第3段.2（第3段.1 の審査の直し。S32-T10。本体A-5・2.2b-5 も同じ HTML）'),
]
SRC = S + '/out/r115'
def sub(text, n, ver, hd):
    out = []
    for line in text.split('\n'):
        if not line.lstrip().startswith('#'):
            line = line.replace('r115', 'r%d' % n).replace('O57zf3', ver).replace('headless152w', hd)
        out.append(line)
    return '\n'.join(out)
prev = 115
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
