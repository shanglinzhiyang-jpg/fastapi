# 審査用の一覧：門 v4 を通った新しい文面のうち、W13 で書きなおした物（置きかえ・足す）を、むすぶ規則の条件と既存の文と並べる
import sys, os, glob, csv, json
P = '/home/user/fastapi/deliveries/CI4/PRG2'
sys.path.insert(0, P + '/道具/prg2c'); sys.path.insert(0, P + '/道具')
import prg2_lib as L, prg2_build as B, prg2_gate2 as G
eng, out = sys.argv[1], sys.argv[2]
R = L.load_final_rules(eng); codes = {r[0]: r for r in R}
dirs = [P + '/辞書/新', P + '/辞書/新2']
newM = [m for d in dirs for p in sorted(glob.glob(os.path.join(d, '意味_*.tsv'))) for m in B.read_tsv(p)]
newV = [v for d in dirs for p in sorted(glob.glob(os.path.join(d, '文面_*.tsv'))) for v in B.read_tsv(p)]
okM, okV, rej, dup = G.gate2(R, newM, newV)
M = {m['meaningId']: m for m in newM}
w13 = {}
for r in csv.DictReader(open(P + '/辞書/下書き2/W13/書きなおし.tsv', encoding='utf-8'), delimiter='\t'):
    w13[r['variantId']] = r
okIds = {v['variantId'] for v in okV}
rows = []
for v in newV:
    vid = v['variantId']
    if vid not in okIds or vid not in w13: continue
    mid = v['meaningId']; m = M.get(mid, {})
    if mid.startswith('R.'):
        anc = [mid[2:]]
    else:
        anc = [a for a in G.split(m.get('anchor')) if a]
    ainfo = []
    for a in anc:
        r = codes.get(a)
        if not r: ainfo.append(f'{a}（規則なし）'); continue
        ainfo.append(f'{a}［段 {r[3]}・型 {r[2]}・条件 {",".join(r[4])}・札 {",".join(r[5])}・既存「{r[6][0][1]}」］')
    rows.append({'variantId': vid, 'meaningId': mid, 'tier': v.get('tier', ''),
                 'mreq': m.get('requires', '') if not mid.startswith('R.') else '', 'mforbids': m.get('forbids', ''),
                 'vreq': v.get('requires', ''), 'claimKind': m.get('claimKind', ''), 'phase': m.get('phase', ''),
                 'anchors': ' ／ '.join(ainfo), 'text': v.get('text', ''),
                 'old': w13[vid].get('元の文面', w13[vid].get('oldText', ''))})
with open(out, 'w', encoding='utf-8', newline='') as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0].keys()), delimiter='\t'); w.writeheader(); w.writerows(rows)
print('rows', len(rows), 'okV', len(okV), 'w13', len(w13))
