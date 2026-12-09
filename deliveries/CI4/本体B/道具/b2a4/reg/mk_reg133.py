#!/usr/bin/env python3
# 全体の回帰試験 r133・r135 の台本を作る（mk_reg130.py の写しで、RUNS と最初の待ち（r132）を変え、run.sh の same_hl の行のすぐあとに same_hl_legacy の行を足した。
# r133＝CI4 本体B-2a-4（O57zh3c・headless171c、新しいゲームの CI4 の初期値 strict。B2A4-T10。r132 と比べる）。r135＝選手カードの修正3件（O57zh3d・headless171d、表示だけ。r133 と比べる）。
# same_hl は既定の strict のちがいで同じにならない見こみ（計画 CI4_BODY_B2a4_PLAN.md §5 D5。回す前に書いた）。same_hl_legacy で legacy を明示した組が同じであることを確かめる。2026-12-09 の作業。保存の時刻を見ること。
import os, re, sys
S = '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad'
RUNS = [
    (133, 'O57zh3c', 'headless171c', 'CI4 本体B-2a-4（新しいゲームの CI4 のモードの初期値を strict に。B2A4-T10。r132（PRG-1 の O57zh3b）と比べる）'),
    (135, 'O57zh3d', 'headless171d', '選手カードの修正3件（得点圏打率のタイル・規定の判定・指標タブの二軍成績。表示だけ。r133 と比べる）'),
]
SRC = S + '/out/r115'
def sub(text, n, ver, hd):
    out = []
    for line in text.split('\n'):
        if not line.lstrip().startswith('#'):
            line = line.replace('r115', 'r%d' % n).replace('O57zf3', ver).replace('headless152w', hd)
        out.append(line)
    return '\n'.join(out)
prev = 132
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
    k = [i for i, l in enumerate(lines) if l.lstrip().startswith('t same_hl ')]
    assert len(k) == 1, k
    lines.insert(k[0] + 1, 't same_hl_legacy 5400 node $S/harness/same_hl_legacy.js $HD ../headless132   # B-2a-4 計画 §5 D5：新しい版だけ legacy を明示して古い版と比べる')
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
