#!/usr/bin/env python3
# CI4 本体B-2a-2 計画 §4 D1 の 3：T14 の正式の比べに使う見かけのフォルダ out/r129m を作る。
#  r129 の全部のファイルを硬いリンクで写し（中身は同じ物。もとのファイルは動かさない・変えない）、
#  やりなおした5つの試験（p7_c・bp2_api・s2_mode・s2_h1・mode_restore）の出力だけを r129fix の物（の硬いリンク）に差しかえる。
#  r129fix で全部が EXIT を書いて終わっていなければ作らない。差しかえた物の一覧を out/r129m/R129M_README.txt に書く。
import os, sys, shutil
S = '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad'
A, F, M = S + '/out/r129', S + '/out/r129fix', S + '/out/r129m'
TESTS = {'p7_c': ['p7_c.log', 'p7/c.json', 'p7/c'], 'bp2_api': ['bp2_api.log', 'bp2_api.json', 'bp2_api_tmp'],
         's2_mode': ['s2_mode.log', 's2_mode.json'], 's2_h1': ['s2_h1.log', 's2_h1.json'], 'mode_restore': ['mode_restore.log', 'mode_restore.json']}
if os.path.exists(M): sys.exit('STOP r129m はもうある')
for t in TESTS:
    lg = os.path.join(F, t + '.log')
    if not os.path.exists(lg) or not open(lg, encoding='utf-8', errors='replace').read().rstrip().splitlines()[-1].startswith('EXIT'): sys.exit('STOP r129fix の ' + t + ' が終わっていない')
def link_tree(src, dst):
    if os.path.isdir(src) and not os.path.islink(src):
        os.makedirs(dst, exist_ok=True)
        for n in sorted(os.listdir(src)): link_tree(os.path.join(src, n), os.path.join(dst, n))
    elif os.path.islink(src): os.symlink(os.readlink(src), dst)
    else: os.link(src, dst)
repl = set(p for v in TESTS.values() for p in v)
def copy_r129(src, dst, rel=''):
    os.makedirs(dst, exist_ok=True)
    for n in sorted(os.listdir(src)):
        r = (rel + '/' + n).lstrip('/')
        if r in repl: continue   # 差しかえる物は r129 から写さない
        s, d = os.path.join(src, n), os.path.join(dst, n)
        if os.path.isdir(s) and not os.path.islink(s): copy_r129(s, d, r)
        elif os.path.islink(s): os.symlink(os.readlink(s), d)
        else: os.link(s, d)
copy_r129(A, M)
log = []
for t, ps in TESTS.items():
    for p in ps:
        s = os.path.join(F, p)
        if os.path.exists(s): link_tree(s, os.path.join(M, p)); log.append(f'{p}\tr129fix')
        else: log.append(f'{p}\tr129fix に無い（r129 の物も入れない）')
with open(os.path.join(M, 'R129M_README.txt'), 'w', encoding='utf-8') as w:
    w.write('見かけのフォルダ（B-2a-2 計画 §4 D1）：r129 の全部の硬いリンクに、ディスクの空きが 0 の時間にかかった5つの試験の出力だけを r129fix の物に差しかえた。もとの r129・r129fix は変えていない。\n')
    w.write('\n'.join(log) + '\n')
print('R129M_OK', len(log)); sys.exit(0)
