# CI4 PRG2 PRG-2：下書きの文面を PRG-2 の門（prg2_gate2.gate2）にかけて、落ちた物と理由を出す（下書きの確かめ用。組み立てはしない）。
#  python3 -I prg2_gate_check2.py <engine.js> <下書きの dir>...   各 dir の 意味_*.tsv・文面_*.tsv をまとめて門にかける（dir どうしの重複も見る）。
#  PRG-1 で通った文面（辞書/新）も最初の dir として渡すこと（重複と ID の重なりを見るため）。
#  静かな時間の測り（B-2a-3 T12・PRG-0 P12・PRG-1 の静かな測り）が動いている間は、終わるまで待ってから回す（測りを乱さないため。計画 D22）。
#  書いた時刻はファイルの保存の時刻（git の commit）を見ること。
import sys, os, glob, collections, subprocess, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
PAT = r'b2a3_quiet_v2\.sh|prg0_quiet(_p12)?\.sh|prg1_quiet\.sh'
w = 0
while subprocess.run(['pgrep', '-f', PAT], stdout=subprocess.DEVNULL).returncode == 0:
    if w == 0: print('静かな時間の測りが動いているので待つ', flush=True)
    time.sleep(30); w += 30
import prg2_lib as L, prg2_build as B, prg2_gate2 as G
eng, dirs = sys.argv[1], sys.argv[2:]
R = L.load_final_rules(eng)
newM = [m for d in dirs for p in sorted(glob.glob(os.path.join(d, '意味_*.tsv'))) for m in B.read_tsv(p)]
newV = [v for d in dirs for p in sorted(glob.glob(os.path.join(d, '文面_*.tsv'))) for v in B.read_tsv(p)]
try:
    okM, okV, rej, dup = G.gate2(R, newM, newV)
except SystemExit as e:
    print('STOP', e); sys.exit(2)
txt = {v.get('variantId'): v.get('text') for v in newV}
print(f'意味 提案 {len(newM)} 通過 {len(okM)}／文面 提案 {len(newV)} 通過 {len(okV)} 落ち {len(rej)} 重複 {dict(dup)}（待った秒 {w}）')
per = collections.Counter(v['meaningId'] for v in okV)
print('意味ごとの通った文面：' + '、'.join(f'{k} {n}' for k, n in sorted(per.items())))
for i, why in rej: print(f'落ち\t{i}\t{why}\t{txt.get(i, "")}')
sys.exit(0)
