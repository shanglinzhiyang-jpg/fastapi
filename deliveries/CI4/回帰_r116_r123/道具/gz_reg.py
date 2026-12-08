#!/usr/bin/env python3
# 比べ終わった回帰試験のフォルダの作業用の大きなファイルを gzip で縮める（r110 と同じ決まり）。
# 対象：512KB より大きい・サブフォルダの中・.log でない・.gz でない・試験の入力の台帳（inputs/MANIFEST.json）に載っていない。
# 消さない（gunzip でもとにもどせる）。対象の一覧を gz_list.txt、説明を GZIP_README.txt に書く。
# 使い方：python3 -I gz_reg.py <回帰試験のフォルダ（例 out/r111）か work/s1/t>
import gzip, json, os, shutil, sys
S = '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad'
d = os.path.abspath(sys.argv[1])
assert (d.startswith(S + '/out/r') or d == S + '/work/s1/t') and os.path.isdir(d), d  # work/s1/t：修正版 S1（納品 94a 済み・試験は終わり）の作業用
prot = {os.path.join(S, e['path']) for e in json.load(open(S + '/inputs/MANIFEST.json'))['entries']}
done, before, after = [], 0, 0
for root, dirs, files in os.walk(d):
    if root == d:
        continue
    for f in sorted(files):
        p = os.path.join(root, f)
        if f.endswith('.log') or f.endswith('.gz') or os.path.islink(p):
            continue
        sz = os.path.getsize(p)
        if sz <= 512 * 1024 or p in prot:
            continue
        with open(p, 'rb') as a, gzip.open(p + '.gz', 'wb', compresslevel=6) as b:
            shutil.copyfileobj(a, b)
        os.remove(p)
        before += sz; after += os.path.getsize(p + '.gz'); done.append(os.path.relpath(p, d))
with open(os.path.join(d, 'gz_list.txt'), 'a', encoding='utf-8') as w:
    for x in done:
        w.write(x + '\n')
with open(os.path.join(d, 'GZIP_README.txt'), 'a', encoding='utf-8') as w:
    w.write('このフォルダの中の作業用の大きなファイル（512KB より大きい・サブフォルダの中・.log でない）を gzip で縮めた（ディスクの空きが足りないため。もとにもどすには gunzip）。対象は gz_list.txt。試験の入力の台帳（inputs/MANIFEST.json）に載っているものは外した。\n')
print('GZ', len(done), 'files', before, '->', after, 'bytes')
