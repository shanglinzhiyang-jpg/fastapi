# apply_review_S.py は requires の文字列ごとにまとめたので、cStyle=11,prevMissed の意味が同じ型（cStyle=11）のほかの意味と mutex にならなかった。cStyle の原子ごとにまとめなおして足す（足すだけ）
import os, re
P = '.'; log = []
for g in ('S1', 'S2'):
    mp = os.path.join(P, g, f'意味_{g}.tsv')
    M = [ln.rstrip('\n').split('\t') for ln in open(mp, encoding='utf-8') if ln.strip()]
    h = M[0]; mi = h.index('mutex'); ai = h.index('requires'); by = {}
    st = lambda r: re.search(r'cStyle=\d+', r[ai]).group(0)
    for r in M[1:]: by.setdefault(st(r), []).append(r[0])
    for r in M[1:]:
        cur = [x for x in r[mi].split(',') if x]; add = [x for x in by[st(r)] if x != r[0] and x not in cur]
        if add: r[mi] = ','.join(cur + add); log.append((g, r[0], add))
    open(mp, 'w', encoding='utf-8').write(''.join('\t'.join(r) + '\n' for r in M))
with open('審査_S_適用.tsv', 'a', encoding='utf-8') as f:
    for g, i, a in log: f.write(f'mutex を足した（cStyle ごとにまとめなおし）\t{i}\t{",".join(a)}\n')
print('FIX_MUTEX', log)
