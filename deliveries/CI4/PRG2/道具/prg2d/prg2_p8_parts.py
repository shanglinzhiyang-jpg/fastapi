# CI4 PRG2 PRG-2：P8 の審査役に渡す物を作る（計画 §10 D35・D36）。O57zh4 の P8（2026-12-09 05:03〜05:05）で手で回した 3 つの手順を、そのまま道具にした。
#  python3 -I prg2_p8_parts.py <出力のフォルダ $H> <版のヘッドレスの engine.js>
#  作る物（$H/p8_parts/）：
#   ・規則の条件.tsv：415 規則の anchor の条件（ci4Facts）と、条件から決まる原子（prg2_build.COND2ATOM）・既存の文面 ID。
#   ・見本_A.md・見本_B.md・見本_C.md：judge --sample の p8_sample.md を、層の前半・層の後半・無作為と選ばれなかった文面に分ける。
#   ・審査の手引き.md：結果/prg2_review/P8_審査の手引き.md の写し（O57zh4 と同じ手引き。数え方・線は変えない）。
#  書いた時刻はファイルの保存の時刻（git の commit）を見ること。
import os, re, shutil, sys
H, ENGINE = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))   # prg2_lib・prg2_build は 道具/ にある（O57zh4 のときは 道具/ で回した）
import prg2_lib as L, prg2_build as B
P = os.path.join(H, 'p8_parts'); os.makedirs(P, exist_ok=True)
R = L.load_final_rules(ENGINE)
with open(os.path.join(P, '規則の条件.tsv'), 'w', encoding='utf-8') as f:
    f.write('meaningId\t型(3つ目)\t段\t条件(ci4Facts)\t条件から決まる原子\t既存の文面ID\n')
    for r in R:
        at = sorted({a for c in (r[4] or []) for a in B.COND2ATOM.get(c, [])})
        f.write('\t'.join(['R.' + r[0], str(r[2]), str(r[3]), ','.join(r[4] or []), ','.join(at), ','.join(t[0] for t in r[6])]) + '\n')
s = open(os.path.join(H, 'p8_sample.md'), encoding='utf-8').read()
parts = re.split(r'(?m)^(?=## )', s); head = parts[0]; secs = parts[1:]
Ls = [x for x in secs if x.startswith('## 層-')]; Os = [x for x in secs if not x.startswith('## 層-')]
half = (len(Ls) + 1) // 2
cnt = {}
for nm, xs in (('A', Ls[:half]), ('B', Ls[half:]), ('C', Os)):
    open(os.path.join(P, f'見本_{nm}.md'), 'w', encoding='utf-8').write(head + ''.join(xs)); cnt[nm] = len(xs)
shutil.copyfile(os.path.join(HERE, '..', '..', '結果', 'prg2_review', 'P8_審査の手引き.md'), os.path.join(P, '審査の手引き.md'))
print('P8_PARTS rules', len(R), 'parts', cnt, 'layerRange A 1-%d B %d-%d' % (half, half + 1, len(Ls)))
