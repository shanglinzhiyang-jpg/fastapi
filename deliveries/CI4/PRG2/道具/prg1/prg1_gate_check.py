# CI4 PRG2 PRG-1：下書きの文面を組み立ての門（prg2_build.gate）にかけて、落ちた物と理由を出す（下書きの確かめ用。組み立てはしない）。
#  python3 -I prg1_gate_check.py <engine.js> <下書きの dir>...   各 dir の 意味_*.tsv・文面_*.tsv を全部まとめて門にかける（dir どうしの重複も見る）
#  出力：通った意味・文面の数、意味ごとの通った文面の数、落ちた物（id・理由・文）。書いた時刻はファイルの保存の時刻を見ること。
import sys, os, glob, collections
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import prg2_lib as L, prg2_build as B
eng, dirs = sys.argv[1], sys.argv[2:]
R = L.load_final_rules(eng)
newM = [m for d in dirs for p in sorted(glob.glob(os.path.join(d, '意味_*.tsv'))) for m in B.read_tsv(p)]
newV = [v for d in dirs for p in sorted(glob.glob(os.path.join(d, '文面_*.tsv'))) for v in B.read_tsv(p)]
try:
    okM, okV, rej, dup = B.gate(R, newM, newV)
except SystemExit as e:
    print('STOP', e); sys.exit(2)
txt = {v.get('variantId'): v.get('text') for v in newV}
print(f'意味 提案 {len(newM)} 通過 {len(okM)}／文面 提案 {len(newV)} 通過 {len(okV)} 落ち {len(rej)} 重複 {dict(dup)}')
per = collections.Counter(v['meaningId'] for v in okV)
print('意味ごとの通った文面：' + '、'.join(f'{k} {n}' for k, n in sorted(per.items())))
for i, w in rej: print(f'落ち\t{i}\t{w}\t{txt.get(i, "")}')
