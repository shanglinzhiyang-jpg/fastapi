# B12-T11 審査：確かめの種 301 の act・agr の指標を3つの版で並べる（判定ではなく参考）。読むだけ。
# python3 -I val_metrics.py <結果/b12/val>
import json, sys, os
H = sys.argv[1]
for k in ['2004G', '2011F', '2007G', '2013G']:
    for hd in ['hl_b1v0', 'headless157', 'headless160']:
        o = json.load(open(os.path.join(H, f'val_{k}_301_{hd}.json'))); a, c, P = o['agr'], o['act'], o['pa']
        rel = {x: round(abs(P['pred'][x] - P['actual'][x]) / P['actual'][x], 4) for x in ('k', 'walk', 'hr')}
        print(k, hd, o['model'], 'act', round(c['logLoss'], 6), 'ece', round(c['ece'], 4), '| agr', round(a['logLoss'], 6), 'ece', round(a['ece'], 4), 'ball', round(a['ecePer']['ball'], 4), '| (d) rel', rel, '| state', o['state'])
