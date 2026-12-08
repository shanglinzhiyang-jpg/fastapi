#!/usr/bin/env python3
# 全体の回帰試験 r130 の台本を作る（mk_reg129.py の写しで、RUNS と最初の待ち（r129）だけを変えた。本体B-2a-3 の B2A3-T14。O57zh1・headless169。wait_go.sh は作るが起こさない：b2a3_q_chain.sh が T12 の静かな時間のあとに go.sh を直接回す（計画 CI4_BODY_B2a3_PLAN.md §3）。2026-12-08 の作業。保存の時刻を見ること）。もとの注：全体の回帰試験 r129 の台本を作る（mk_reg128.py の写しで、RUNS と最初の待ち（r128）だけを変えた。本体B-2a-2 の B2A2-T14。O57zg9・headless168。2026-12-08 の作業。保存の時刻を見ること）。もとの注：全体の回帰試験 r128 の台本を作る（mk_reg127.py の写しで、RUNS と最初の待ち（r127）だけを変えた。本体B-2a の B2A-T14。O57zg8・headless167 ができてから回す。2026-12-08 の作業。保存の時刻を見ること）。もとの注：全体の回帰試験 r126 の台本を作る（mk_reg124.py の写しで、RUNS と最初の待ち（r125）だけを変えた。合わせ版 O57zg6・納品105。2026-12-08 の作業。保存の時刻を見ること）。もとの注：全体の回帰試験 r124・r125 の台本を作る（mk_reg116.py の写しで、RUNS と最初の待ち（r123）だけを変えた）。もとの注：全体の回帰試験 r116〜r123 の台本を作る。r115 の台本（run.sh・p61.sh・go.sh・wait_go.sh）の写しで、
# コメントでない行の「r115」「O57zf3」「headless152w」だけを置きかえる（試験の中身・引数・時間の上限は同じ）。
# 版の並びは一列（各回は前の回と比べる）：O57zf3(r115) → zf4 → zf5 → zf6 → zf7 → zf8 → zf9 → zg1 → zg2。
# 足したこと：go.sh の終わりに、その回の出力のサブフォルダの作業用の大きなファイルを gz_reg.py で縮める
#   （比べ regcmp.py の項目は減らないことを r108 と r111 の比べなおしで確かめた：同じ 820・変わった 0、結果の JSON は場所の文字だけちがう）。
# 書いた時刻はファイルの保存の時刻を見ること。
import os, re, sys
S = '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad'
RUNS = [
    (130, 'O57zh1', 'headless169', 'CI4 本体B-2a-3（監督の指定の判断の計画と比較モデルの候補からも中央を外す直し。B2A3-T14。r129（土台 O57zg9）と r126（納品105 の O57zg6）の両方と比べる）'),
]
SRC = S + '/out/r115'
def sub(text, n, ver, hd):
    out = []
    for line in text.split('\n'):
        if not line.lstrip().startswith('#'):
            line = line.replace('r115', 'r%d' % n).replace('O57zf3', ver).replace('headless152w', hd)
        out.append(line)
    return '\n'.join(out)
prev = 129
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
