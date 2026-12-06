# P0：基準の成績（bp0_base.js の結果の JSON）を表にする。値は JSON にあるものだけを使う（作らない）
# python3 bp0_table.py <out/bp0>  → 標準出力に Markdown
import json, sys, glob, os
d = sys.argv[1]
rows = []
for f in sorted(glob.glob(os.path.join(d, 'base_*_s*.json'))):
    try:
        j = json.load(open(f))
    except Exception as e:
        print(f'<!-- 読めない: {os.path.basename(f)} {e} -->'); continue
    rows.append(j)
if not rows:
    print('（結果がまだない）'); sys.exit(0)
def g(r, *ks):
    x = r['run']['stats']
    for k in ks: x = x.get(k) if isinstance(x, dict) else None
    return x
cols = [
    ('リーグ', lambda r: str(r['leagueYear'])), ('種', lambda r: str(r['run']['seed'])),
    ('試合', lambda r: f"{r['run']['done']}/{r['run']['N']}"),
    ('打席', lambda r: f"{g(r,'PA'):,}"),
    ('打率', lambda r: f"{g(r,'AVG'):.3f}"), ('出塁率', lambda r: f"{g(r,'OBP'):.3f}"), ('長打率', lambda r: f"{g(r,'SLG'):.3f}"),
    ('BABIP', lambda r: f"{g(r,'BABIP'):.3f}"), ('本/打席', lambda r: f"{g(r,'HR_PA'):.4f}"), ('三振/打席', lambda r: f"{g(r,'K_PA'):.4f}"),
    ('四球/打席', lambda r: f"{g(r,'BB_PA'):.4f}"), ('死球/打席', lambda r: f"{g(r,'HBP_PA'):.4f}"),
    ('防御率', lambda r: f"{g(r,'ERA'):.2f}"), ('得点/試合', lambda r: f"{g(r,'R_G'):.2f}"),
]
print('| ' + ' | '.join(c[0] for c in cols) + ' |')
print('|' + '---|' * len(cols))
for r in rows: print('| ' + ' | '.join(c[1](r) for c in cols) + ' |')
print()
cols2 = [
    ('リーグ', lambda r: str(r['leagueYear'])), ('種', lambda r: str(r['run']['seed'])),
    ('安打の内訳 1B/2B/3B/HR', lambda r: '/'.join(f"{g(r,'hitMix',k):.3f}" for k in ['1B','2B','3B','HR'])),
    ('内野安打/安打', lambda r: f"{g(r,'IFH_H'):.3f}"), ('ゴロ/フライ', lambda r: f"{g(r,'GB_FB'):.3f}"),
    ('引っぱり/中/流し', lambda r: '/'.join(str(g(r,'spray',k)) for k in ['PULL','CENT','OPPO'])),
    ('盗塁/盗塁死', lambda r: f"{g(r,'SB')}/{g(r,'CS')}"), ('併殺打', lambda r: str(g(r,'GIDP'))),
    ('犠飛/犠打', lambda r: f"{g(r,'SF')}/{g(r,'SH')}"), ('進塁の機会/余分な進塁/走塁死', lambda r: f"{g(r,'XBO')}/{g(r,'XBT')}/{g(r,'OOB')}"),
    ('失策（守備の記録）', lambda r: str(g(r,'E_total'))), ('併殺（守備の記録）', lambda r: str(g(r,'DP_total_fld'))),
]
print('| ' + ' | '.join(c[0] for c in cols2) + ' |')
print('|' + '---|' * len(cols2))
for r in rows: print('| ' + ' | '.join(c[1](r) for c in cols2) + ' |')
print()
cols3 = [
    ('リーグ', lambda r: str(r['leagueYear'])), ('種', lambda r: str(r['run']['seed'])),
    ('新しいシーズンの用意 ms', lambda r: f"{r['run']['ms']['newSeason']:,}"), ('1シーズン ms', lambda r: f"{r['run']['ms']['season']:,}"),
    ('1試合あたり ms（目安）', lambda r: f"{r['run']['ms']['season'] / max(1, g(r,'teamGames') / 2):.0f}"),
    ('メモリ MB', lambda r: str(r['run']['rss'])), ('状態ハッシュ', lambda r: r['run']['stateHash']),
    ('同じ種でもう一度', lambda r: ('同じ' if r['repeat']['same'] else 'ちがう') + f"（{r['repeat']['stateHash']}）" if r.get('repeat') else '—'),
]
print('| ' + ' | '.join(c[0] for c in cols3) + ' |')
print('|' + '---|' * len(cols3))
for r in rows: print('| ' + ' | '.join(c[1](r) for c in cols3) + ' |')
print()
fp = {}
for r in rows:
    for ps, o in (g(r, 'fieldByPos') or {}).items():
        a = fp.setdefault(ps, {'E': 0, 'DP': 0, 'PO': 0, 'A': 0, 'n': 0}); a['n'] += 1
        for k in ['E', 'DP', 'PO', 'A']: a[k] += o.get(k, 0)
order = ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF']
ks = [p for p in order if p in fp] + [p for p in fp if p not in order]
print('守備位置ごと（上の全部の種の平均・1シーズン12球団の合計）')
print()
print('| 位置 | 刺殺 | 補殺 | 失策 | 併殺 |')
print('|---|---|---|---|---|')
for p in ks:
    a = fp[p]; n = a['n']
    print(f"| {p} | {a['PO']/n:.0f} | {a['A']/n:.0f} | {a['E']/n:.0f} | {a['DP']/n:.0f} |")
