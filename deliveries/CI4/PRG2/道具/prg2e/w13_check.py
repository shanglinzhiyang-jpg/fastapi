# W13：書きなおしを試しの写しに入れて門にかけ、対象の 438 件の結果を出す
import json, glob, os, re, sys, shutil, subprocess, collections
ROOT = '/home/user/fastapi/deliveries/CI4/PRG2'
SP = '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad'
WORK = SP + '/work/prg2/w13'
TEST = SP + '/work/prg2/w13test'
ENG = SP + '/headless171b/engine.js'
D = json.load(open(ROOT + '/辞書/下書き2/W13/対象.json', encoding='utf-8'))
byV = {x['variantId']: x for x in D}
rw = {}
for p in sorted(glob.glob(WORK + '/rw*.tsv')):
    for ln in open(p, encoding='utf-8'):
        ln = ln.rstrip('\n')
        if not ln.strip() or ln.startswith('#'): continue
        vid, t = ln.split('\t')
        if vid not in byV: print('知らない ID', vid); continue
        if vid in rw: print('二重', vid)
        rw[vid] = t
drop = set()
if os.path.exists(WORK + '/drop.tsv'):
    for ln in open(WORK + '/drop.tsv', encoding='utf-8'):
        if ln.strip() and not ln.startswith('#'): drop.add(ln.split('\t')[0])
def newid(vid):
    a, n = vid.rsplit('/', 1); return f'{a}/{int(n) + 100}'
SLOT = re.compile(r'\{(\w+)\}')
used = set()
for d in ('新', '新2'):
    for p in glob.glob(f'{ROOT}/辞書/{d}/文面_*.tsv'):
        for ln in open(p, encoding='utf-8').readlines()[1:]:
            if ln.strip(): used.add(ln.split('\t')[0])
# 写し
if os.path.exists(TEST): shutil.rmtree(TEST)
os.makedirs(TEST)
for p in glob.glob(ROOT + '/辞書/新2/*.tsv'):
    lines = open(p, encoding='utf-8').read().split('\n')
    if os.path.basename(p).startswith('文面_'):
        head = lines[0].split('\t'); out = [lines[0]]
        for ln in lines[1:]:
            if not ln.strip(): continue
            c = ln.split('\t'); vid = c[0]
            if vid in rw and byV[vid]['src'] == '新2' and vid not in drop: c[head.index('text')] = rw[vid]
            out.append('\t'.join(c))
        open(TEST + '/' + os.path.basename(p), 'w', encoding='utf-8').write('\n'.join(out) + '\n')
    else:
        shutil.copy(p, TEST)
w13 = ['variantId\tmeaningId\ttext\ttier\tform\ttone\trequires']
idmap = {}
problems = []
for vid, t in rw.items():
    x = byV[vid]
    if sorted(set(SLOT.findall(t))) != sorted(set(SLOT.findall(x['text'])) ) or len(SLOT.findall(t)) != len(SLOT.findall(x['text'])):
        problems.append((vid, '差し込みの集まりがちがう'))
    if any(w in t for w in ('中央', '真ん中', '着目点：', '選択方針：')): problems.append((vid, '禁止の語'))
    if vid in drop: continue
    if x['src'] == '新':
        nid = newid(vid)
        if nid in used: problems.append((vid, 'ID が使われている ' + nid))
        idmap[nid] = vid
        w13.append('\t'.join([nid, x['meaningId'], t, x['tier'], x['form'], x['tone'], x['requires']]))
    else:
        idmap[vid] = vid
open(TEST + '/文面_W13.tsv', 'w', encoding='utf-8').write('\n'.join(w13) + '\n')
r = subprocess.run(['python3', '-I', ROOT + '/道具/prg2c/prg2_gate_check2.py', ENG, ROOT + '/辞書/新', TEST], capture_output=True, text=True, cwd='/home/user/fastapi')
out = r.stdout.split('\n')
open(WORK + '/gate_out.txt', 'w', encoding='utf-8').write(r.stdout + r.stderr)
summary = out[0]
fails = {}
for ln in out:
    if ln.startswith('落ち\t'):
        _, i, why, txt = (ln.split('\t') + ['', '', '', ''])[:4]
        fails[i] = why
cnt = collections.Counter(); ex = collections.Counter()
detail = []
for nid, vid in idmap.items():
    w = fails.get(nid)
    if w is None: cnt['通過'] += 1
    elif w.startswith('版4(9)') or w.startswith('版4(12)'): cnt['想定内 ' + w[:7]] += 1; ex[w[:7]] += 1
    else: cnt['落ち'] += 1; detail.append((vid, w, rw[vid]))
print(summary)
print('書きなおし', len(rw), '捨て', len(drop), '門にかけた', len(idmap), dict(cnt))
for p in problems: print('問題', *p)
for vid, w, t in detail: print('落ち', vid, w, t, sep='\t')
if '-v' in sys.argv:
    for nid, vid in idmap.items():
        w = fails.get(nid)
        if w and (w.startswith('版4(9)') or w.startswith('版4(12)')): print('想定内', vid, w[:60], sep='\t')
