# S3 の下書きの自分用の確かめ：対象の規則を覆ったか、意味の中の文どうしの近さ、ほかの下書き・PRG-1 の文との近さ、字数。
import sys, os, csv, glob, json, itertools
sys.path.insert(0, '/home/user/fastapi/deliveries/CI4/PRG2/道具')
import prg2_lib as L
P = '/home/user/fastapi/deliveries/CI4/PRG2/辞書'


def rd(p):
    with open(p, encoding='utf-8') as f: return list(csv.DictReader(f, delimiter='\t'))


T = json.load(open(P + '/下書き2/targets_S3.json', encoding='utf-8'))
tpl = {r['code']: r['templates'] for s in T for r in s['rules']}
M3 = rd(P + '/下書き2/S3/意味_S3.tsv'); V3 = rd(P + '/下書き2/S3/文面_S3.tsv')
anc = {m['meaningId']: m['anchor'] for m in M3}
print('覆っていない規則：', sorted(set(tpl) - set(anc.values())))
others = []
for d in ('新', '下書き2/S1', '下書き2/S2', '下書き2/OR'):
    for p in glob.glob(f'{P}/{d}/文面_*.tsv'): others += [(v['variantId'], v['text']) for v in rd(p)]
by = {}
for v in V3: by.setdefault(v['meaningId'], []).append(v)
worst = []
for mid, vs in by.items():
    for a, b in itertools.combinations(vs, 2):
        j = L.jaccard(a['text'], b['text'])
        if j >= 0.45: worst.append((round(j, 2), a['variantId'], b['variantId']))
print('意味の中で近い組（Jaccard 0.45 以上）：', sorted(worst, reverse=True))
allnew = [(v['variantId'], v['text']) for v in V3]
near = []
for v in V3:
    cand = [(L.jaccard(v['text'], t), i) for i, t in others + allnew if i != v['variantId'] and i.split('/')[0] != v['meaningId']]
    cand += [(L.jaccard(v['text'], t), 'TPL:' + anc[v['meaningId']]) for t in tpl[anc[v['meaningId']]]]
    j, i = max(cand)
    if j >= 0.5: near.append((round(j, 2), v['variantId'], i))
print('ほかの文と近い（0.5 以上）：', sorted(near, reverse=True))
for v in V3:
    n = len(L.filled(v['text']))
    if not 34 <= n <= 96: print('字数', n, v['variantId'])
