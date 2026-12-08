import sys, json, itertools, glob, os
sys.path.insert(0, '/home/user/fastapi/deliveries/CI4/PRG2/道具')
import prg2_lib as L, prg2_build as B
D='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/prg1/'
V=B.read_tsv(D+'draft/C/文面_C.tsv'); M={m['meaningId']:m for m in B.read_tsv(D+'draft/C/意味_C.tsv')}
T={r['code']:r for r in json.load(open(D+'brief/targets_all.json'))}
lens=[len(L.filled(v['text'])) for v in V]; print('len min/max', min(lens), max(lens))
for v in V:
    n=len(L.filled(v['text']))
    if n<34 or n>95: print('  len', n, v['variantId'], L.filled(v['text']))
pairs=[]
for a,b in itertools.combinations(V,2):
    j=L.jaccard(a['text'],b['text'])
    if j>=0.5: pairs.append((j,a['variantId'],b['variantId']))
pairs.sort(reverse=True); print('pairs >=0.5:', len(pairs))
for p in pairs[:25]: print('  %.2f %s %s'%p)
print('vs anchor templates >=0.45:')
for v in V:
    for c in M[v['meaningId']]['anchor'].split(','):
        for tid,t in T[c]['templates']:
            j=L.jaccard(v['text'],t)
            if j>=0.45: print('  %.2f %s %s'%(j,v['variantId'],tid))
others=[x for d in ('A','B') for p in glob.glob(D+f'draft/{d}/文面_*.tsv') for x in B.read_tsv(p)]
print('other drafts', len(others))
for v in V:
    for o in others:
        k=L.dup_kind(v['text'],o['text'])
        if k: print('  dup vs other', k, v['variantId'], o['variantId'])
from collections import Counter
for mid in M:
    vs=[v for v in V if v['meaningId']==mid]
    print(mid, len(vs), dict(Counter(v['form'] for v in vs)))
