# CI4 PRG2 PRG-2.4（計画 §10 D45 の equiv）：対照のヘッドレス headless172f0 を作る（試験のためだけ。納品しない）。試験の前に書いた。
#  対照＝O57zh4f と同じコード（prg2-2.4）・同じ辞書の版の文字（prg2-d2.5）で、
#   (1) 辞書の 新4・新5 の「足した文面」（文面_*.tsv）を入れない。上書きの表（上書き_*.tsv の drop・forbids）は、対照の辞書にある文面の行だけ当てる
#       （外す・禁じるは O57zh4f と同じにして、対照の文面の集まりを O57zh4f の部分集合にする。部分集合でなければ止める）、
#   (2) 表示の層の除外のうち D44・D45 で足した物を外す：PRG2_TPL_FB の finishSame・finishDiff（D44）と PAIR-07-1〜5 の brk（D45）、
#       PRG2_SKIP_TPL の XSEQ-01-1〜3・TSU-13（D45）、
#   (3) 取りちがえの確かめのため、関数 prg2CtrlF0 を足す（O57zh4f には無い。prg2_equiv_d45.js が確かめる）。
#  ほかは変えない。ゲームのコード（O57zh4f の HTML・headless172f）は変えない（headless172f を写し、写しの engine.js の中だけ置きかえる）。
#  記録の文（mode record）は (2) の除外を使わないので、記録の文の候補の数（cand）は「O57zh4f が対照以上」になるはず（(1) で足した文面だけがちがう）。
#  使い方：python3 -I prg2_ctrl_f0.py <O57zh4f の zzci4r.js> <土台の engine.js（組み立てと同じ headless172e）> <辞書の dir> <headless172f> <作る headless172f0> <作業の dir>
#  書いた時刻はファイルの保存の時刻を見ること。
import sys, os, shutil, subprocess, json, hashlib, glob, csv
mod, base_eng, dic, hd, hd0, work = sys.argv[1:7]
here = os.path.dirname(os.path.abspath(__file__))
if os.path.exists(hd0): sys.exit('STOP もうある：' + hd0)
os.makedirs(work, exist_ok=True)
m0 = os.path.join(work, 'zzci4r_f0.js'); shutil.copyfile(mod, m0)
inv = os.path.join(dic, '..', '結果', 'prg0', 'inventory.json')
if not os.path.exists(inv): sys.exit('STOP 棚卸し 結果/prg0/inventory.json が無い')
os.makedirs(os.path.join(work, 'prg0'), exist_ok=True); shutil.copyfile(inv, os.path.join(work, 'prg0', 'inventory.json'))
# (1) 対照の辞書：写して、新4・新5 の文面_*.tsv を除き、上書きの表を対照の辞書にある文面の行だけにする
d0 = os.path.join(work, 'dic')
if os.path.exists(d0): sys.exit('STOP もうある：' + d0)
shutil.copytree(dic, d0)
def rd(p):
    with open(p, encoding='utf-8', newline='') as f: L = f.read().split('\n')
    return [l for l in L if l != '']
have = set()
for d in ('新', '新2', '新3'):
    for p in sorted(glob.glob(os.path.join(d0, d, '文面_*.tsv'))):
        L = rd(p); h = L[0].split('\t'); iv = h.index('variantId')
        for l in L[1:]: have.add(l.split('\t')[iv])
removed, kept_ov, skipped_ov = [], 0, 0
for d in ('新4', '新5'):
    for p in sorted(glob.glob(os.path.join(d0, d, '文面_*.tsv'))): removed.append(os.path.relpath(p, d0)); os.remove(p)
    for p in sorted(glob.glob(os.path.join(d0, d, '上書き_*.tsv'))):
        L = rd(p); h = L[0].split('\t'); iv = h.index('variantId'); out = [L[0]]
        for l in L[1:]:
            if l.split('\t')[iv] in have: out.append(l); kept_ov += 1
            else: skipped_ov += 1
        open(p, 'w', encoding='utf-8').write('\n'.join(out) + '\n')
        # 文面の無いフォルダは組み立てが止める（「TSV が無い」）ので、しぼった上書きの表は 新3 の所に名前を変えて置き、新4・新5 は組み立てに渡さない（当てる順は 新3 の表のあと）
        shutil.copyfile(p, os.path.join(d0, '新3', '上書き_zz_ctrl_' + d + '_' + os.path.basename(p)[len('上書き_'):]))
    shutil.rmtree(os.path.join(d0, d))
# D45 の追記 2（O57zh4g の対照 headless172g0 を作る前）：辞書の版の文字を決め打ち（prg2-d2.5）でなく、渡された版の zzci4r.js の PRG2_DICT の行から読む（O57zh4g は prg2-d2.6）。ほかは変えない
DV = [l for l in open(mod, encoding='utf-8').read().split('\n') if l.startswith('const PRG2_DICT = ')][0].split('"')[1]
r = subprocess.run([sys.executable, '-I', os.path.join(here, 'prg2_build4.py'), base_eng, d0, m0, os.path.join(work, 'build'), '--dict', DV, '--new', '新,新2,新3'], capture_output=True, text=True)
open(os.path.join(work, 'build4.log'), 'w', encoding='utf-8').write(r.stdout + r.stderr)
if r.returncode != 0: sys.exit('STOP prg2_build4 の誤り（build4.log）')
A = open(mod, encoding='utf-8').read().split('\n'); B = open(m0, encoding='utf-8').read().split('\n')
DATA = ('const PRG2_DICT ', 'const PRG2_BUILD ', 'const PRG2_NEW_MEANINGS ', 'const PRG2_NEW_VARIANTS ', 'const PRG2_NEAR ')
def pick(L, k):
    x = [s for s in L if s.startswith(k)]
    if len(x) != 1: sys.exit(f'STOP {k} が {len(x)} 行')
    return x[0]
ids = lambda L: [v['variantId'] if isinstance(v, dict) else v[0] for v in json.loads(pick(L, 'const PRG2_NEW_VARIANTS ')[len('const PRG2_NEW_VARIANTS = Object.freeze('):-2])]
try:
    vf, v0 = ids(A), ids(B)
except Exception as e:
    sys.exit('STOP PRG2_NEW_VARIANTS が読めない：' + str(e))
extra = sorted(set(v0) - set(vf))
if extra: sys.exit('STOP 対照の文面が O57zh4f の部分集合でない：' + ','.join(extra[:20]))
rep = []
for k in DATA:
    a, b = pick(A, k), pick(B, k)
    if k == 'const PRG2_DICT ' and a != b: sys.exit('STOP 辞書の版の文字がちがう：' + a + ' / ' + b)
    if a != b: rep.append([a, b])
SK = "const PRG2_SKIP_TPL = new Set(['XBAT-09-3', 'XGAME-02-3', 'XRUN-02-3', 'XRUN-10-3', 'UMPIRE-02-2', 'HISTORY-05-2', 'WEAK-01-2', 'XPITCH-06-2', 'XSAFE-05-2', 'XSEQ-01-1', 'XSEQ-01-2', 'XSEQ-01-3', 'TSU-13']);"
if A.count(SK) != 1: sys.exit('STOP PRG2_SKIP_TPL の行が見つからない')
rep.append([SK, "const PRG2_SKIP_TPL = new Set(['XBAT-09-3', 'XGAME-02-3', 'XRUN-02-3', 'XRUN-10-3', 'UMPIRE-02-2', 'HISTORY-05-2', 'WEAK-01-2', 'XPITCH-06-2', 'XSAFE-05-2']);  // 対照 headless172f0（試験のためだけ）：D45 の 4 つを外した"])
FBL = [s for s in A if ('finishSame: true' in s or 'finishDiff: true' in s or 'brk: true' in s) and s.startswith('  ')]
if not FBL: sys.exit('STOP PRG2_TPL_FB の finishSame・finishDiff・brk の行が見つからない')
import re
for s in FBL:
    t = re.sub(r"\s*'[^']+': \{ (?:finishSame|finishDiff|brk): true \},?", '', s)
    if t.strip() in ('', '});', '}),'): t = s[:len(s) - len(s.lstrip())] + t.strip() if t.strip() else '  // 対照 headless172f0：finishSame・finishDiff・brk の行を外した'
    if re.search(r'(?:finishSame|finishDiff|brk): true', t): sys.exit('STOP 外しきれない行：' + s[:80])
    rep.append([s, t])
rep.append(['const PRG2_V = ', None])  # 印の関数は PRG2_V の行の前に足す（下で行ごと置きかえ）
shutil.copytree(hd, hd0)
p = os.path.join(hd0, 'engine.js'); s = open(p, encoding='utf-8').read()
for a, b in rep:
    if b is None:
        L = [l for l in s.split('\n') if l.startswith(a)]
        if len(L) != 1: shutil.rmtree(hd0); sys.exit(f'STOP engine.js に PRG2_V の行が {len(L)} 回')
        s = s.replace(L[0] + '\n', 'function prg2CtrlF0() { return 1; }  // 対照 headless172f0（試験のためだけ）\n' + L[0] + '\n', 1); continue
    n = s.count(a + '\n')
    if n != 1: shutil.rmtree(hd0); sys.exit(f'STOP engine.js に {n} 回（1回のはず）：{a[:60]!r}')
    s = s.replace(a + '\n', b + '\n')
open(p, 'w', encoding='utf-8').write(s)
chk = subprocess.run(['node', '--check', p], capture_output=True, text=True)
if chk.returncode != 0: shutil.rmtree(hd0); sys.exit('STOP 対照の engine.js が構文の誤り：' + chk.stderr[:400])
info = {'hd': os.path.basename(hd), 'hd0': os.path.basename(hd0), 'replaced': len(rep), 'variantsNew': {'f': len(vf), 'f0': len(v0)}, 'onlyF': len(set(vf) - set(v0)),
        'removedTsv': removed, 'overlayKept': kept_ov, 'overlaySkipped': skipped_ov, 'fbLines': len(FBL),
        'engineSha': {'f': hashlib.sha256(open(os.path.join(hd, 'engine.js'), 'rb').read()).hexdigest()[:16], 'f0': hashlib.sha256(open(p, 'rb').read()).hexdigest()[:16]}}
json.dump(info, open(os.path.join(work, 'ctrl_f0.json'), 'w'), ensure_ascii=False, indent=1)
print('PRG2_CTRL_F0', json.dumps(info, ensure_ascii=False))
