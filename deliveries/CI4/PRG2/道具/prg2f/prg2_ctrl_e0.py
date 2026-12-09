# CI4 PRG2 PRG-2.3（計画 §10 D44 の追記・追記 2 の equiv）：対照のヘッドレス headless172e0 を作る（試験のためだけ。納品しない）。
#  対照＝O57zh4e と同じコード（prg2-2.3）・同じ辞書の版の文字（prg2-d2.4）で、
#   (1) 辞書に 新4（D44 と追記の文面・上書きの表）を入れない、
#   (2) PRG2_TPL_FB の finishSame・finishDiff（TAN-01・TAN-11・XSEQ-10-1〜3・TSU-13・TSU-01・NIS-01・TAN-05）を外す、
#   (3) 取りちがえの確かめのため、関数 prg2CtrlE0 を足す（O57zh4e には無い。prg2_equiv_d44.js が確かめる）。
#  ほかは変えない。ゲームのコード（O57zh4e の HTML・headless172e）は変えない（headless172e を写し、写しの engine.js の中だけ置きかえる）。
#  使い方：python3 -I prg2_ctrl_e0.py <O57zh4e の zzci4r.js> <土台の engine.js（組み立てと同じ headless172d）> <辞書の dir> <headless172e> <作る headless172e0> <作業の dir>
#  書いた時刻はファイルの保存の時刻を見ること。
import sys, os, shutil, subprocess, json, hashlib
mod, base_eng, dic, hd, hd0, work = sys.argv[1:7]
here = os.path.dirname(os.path.abspath(__file__))
if os.path.exists(hd0): sys.exit('STOP もうある：' + hd0)
os.makedirs(work, exist_ok=True)
m0 = os.path.join(work, 'zzci4r_e0.js'); shutil.copyfile(mod, m0)
# 組み立てと同じ棚卸し（PRG2_BUILD の existingDupPairs の数。表示の数だけで選び方には使わない）を読むよう、build の 1 つ上の prg0/ に写す
inv = os.path.join(dic, '..', '結果', 'prg0', 'inventory.json')
if not os.path.exists(inv): sys.exit('STOP 棚卸し 結果/prg0/inventory.json が無い')
os.makedirs(os.path.join(work, 'prg0'), exist_ok=True); shutil.copyfile(inv, os.path.join(work, 'prg0', 'inventory.json'))
r = subprocess.run([sys.executable, '-I', os.path.join(here, 'prg2_build3.py'), base_eng, dic, m0, os.path.join(work, 'build'), '--dict', 'prg2-d2.4', '--new', '新,新2,新3'], capture_output=True, text=True)
open(os.path.join(work, 'build3.log'), 'w', encoding='utf-8').write(r.stdout + r.stderr)
if r.returncode != 0: sys.exit('STOP prg2_build3 の誤り（build3.log）')
A = open(mod, encoding='utf-8').read().split('\n'); B = open(m0, encoding='utf-8').read().split('\n')
DATA = ('const PRG2_DICT ', 'const PRG2_BUILD ', 'const PRG2_NEW_MEANINGS ', 'const PRG2_NEW_VARIANTS ', 'const PRG2_NEAR ')
def pick(L, k):
    x = [s for s in L if s.startswith(k)]
    if len(x) != 1: sys.exit(f'STOP {k} が {len(x)} 行')
    return x[0]
rep = []
for k in DATA:
    a, b = pick(A, k), pick(B, k)
    if k == 'const PRG2_DICT ' and a != b: sys.exit('STOP 辞書の版の文字がちがう：' + a + ' / ' + b)
    if a != b: rep.append([a, b])
FB1 = "  'TAN-01': { finishSame: true }, 'TAN-11': { finishSame: true }, 'XSEQ-10-1': { finishSame: true }, 'XSEQ-10-2': { finishSame: true }, 'XSEQ-10-3': { finishSame: true },"
FB2 = "  'TSU-13': { finishSame: true }, 'TSU-01': { finishDiff: true }, 'NIS-01': { finishDiff: true }, 'TAN-05': { finishDiff: true } });"
for s in (FB1, FB2):
    if A.count(s) != 1: sys.exit('STOP PRG2_TPL_FB の行が見つからない：' + s[:60])
rep.append([FB1, "  // 対照 headless172e0（試験のためだけ）：finishSame を外した"])
rep.append([FB2, "  }); function prg2CtrlE0() { return 1; }  // 対照 headless172e0（試験のためだけ）：finishSame・finishDiff を外した"])
shutil.copytree(hd, hd0)
p = os.path.join(hd0, 'engine.js'); s = open(p, encoding='utf-8').read()
for a, b in rep:
    n = s.count(a + '\n')
    if n != 1: shutil.rmtree(hd0); sys.exit(f'STOP engine.js に {n} 回（1回のはず）：{a[:60]!r}')
    s = s.replace(a + '\n', b + '\n')
open(p, 'w', encoding='utf-8').write(s)
nv = lambda L: len(json.loads(pick(L, 'const PRG2_NEW_VARIANTS ')[len('const PRG2_NEW_VARIANTS = Object.freeze('):-2]))
info = {'hd': os.path.basename(hd), 'hd0': os.path.basename(hd0), 'replaced': len(rep), 'variantsNew': {'e': nv(A), 'e0': nv(B)},
        'engineSha': {'e': hashlib.sha256(open(os.path.join(hd, 'engine.js'), 'rb').read()).hexdigest()[:16], 'e0': hashlib.sha256(open(p, 'rb').read()).hexdigest()[:16]}}
json.dump(info, open(os.path.join(work, 'ctrl_e0.json'), 'w'), ensure_ascii=False, indent=1)
print('PRG2_CTRL_E0', json.dumps(info, ensure_ascii=False))
