#!/usr/bin/env python3
# CI4 PRG2 PRG-2（計画 §10 D30）：W13 の書きなおし（辞書/下書き2/W13/書きなおし.tsv。最初の文に規則の判断を入れた 435 件）を辞書/新2 に入れる。何度当てても同じ（冪等）。
#  ・元の ID が新2 の物（variantId＝元のID）：新2 の 文面_*.tsv の同じ ID の行の text だけを置きかえる（meaningId・tier・requires が同じことを確かめる。form・tone は元のまま）。
#  ・元の ID が 辞書/新 の物（variantId は番号に 100 を足した新しい ID）：辞書/新2/文面_W13.tsv に足す（辞書/新 は PRG-1 の登録なので変えない。版4に落ちる元の行は PRG-2 の登録から外れる）。
#  ・外した 3 件（O.take2_zone/1・S.yan_runner/1・S.ish_block/1）は書きなおし.tsv に無いので、新2 の元の文のまま（門の版4(13) で落ちる）。
#  ログ：辞書/下書き2/W13/適用.tsv。書いた時刻はファイルの保存の時刻を見ること。
# python3 -I apply_W13.py <PRG2 の dir>
import sys, os, glob, csv
P = sys.argv[1]; D2 = os.path.join(P, '辞書', '新2'); D1 = os.path.join(P, '辞書', '新'); W = os.path.join(P, '辞書', '下書き2', 'W13')
H = ['variantId', 'meaningId', 'text', 'tier', 'form', 'tone', 'requires']
def rd(p):
    L = open(p, encoding='utf-8').read().split('\n'); h = L[0].split('\t'); rows = []
    for s in L[1:]:
        if not s: continue
        c = s.split('\t'); rows.append({k: (c[i] if i < len(c) else '') for i, k in enumerate(h)})
    return h, rows
def wr(p, h, rows): open(p, 'w', encoding='utf-8').write('\t'.join(h) + '\n' + ''.join('\t'.join(r.get(k, '') for k in h) + '\n' for r in rows))
_, W13 = rd(os.path.join(W, '書きなおし.tsv'))
old1 = {}; [old1.update({r['variantId']: r}) for f in sorted(glob.glob(os.path.join(D1, '文面_*.tsv'))) for r in rd(f)[1]]
files2 = {f: rd(f) for f in sorted(glob.glob(os.path.join(D2, '文面_*.tsv'))) if not f.endswith('文面_W13.tsv')}
idx2 = {r['variantId']: (f, i) for f, (h, rows) in files2.items() for i, r in enumerate(rows)}
log, add, nIn, nNew, nSame = [], [], 0, 0, 0
for r in W13:
    v, o = r['variantId'], r['元のID']
    if v == o:
        if v not in idx2: sys.exit(f'STOP 新2 に {v} が無い')
        f, i = idx2[v]; row = files2[f][1][i]
        for k in ('meaningId', 'tier', 'requires'):
            if row[k] != r[k]: sys.exit(f'STOP {v} の {k} がちがう：{row[k]!r} と {r[k]!r}')
        if row['text'] == r['text']: nSame += 1; log.append([v, o, os.path.basename(f), '同じ（もう当たっている）']); continue
        log.append([v, o, os.path.basename(f), '置きかえ：' + row['text'] + ' → ' + r['text']]); row['text'] = r['text']; nIn += 1
    else:
        if o not in old1: sys.exit(f'STOP 辞書/新 に元の {o} が無い')
        if v in old1 or v in idx2: sys.exit(f'STOP 新しい ID {v} がもう使われている')
        b = old1[o]
        for k in ('meaningId', 'tier', 'requires'):
            if b[k] != r[k]: sys.exit(f'STOP {v}（元 {o}）の {k} がちがう')
        add.append({k: r[k] for k in H}); log.append([v, o, '文面_W13.tsv', '足す（元の文：' + b['text'] + '）']); nNew += 1
for f, (h, rows) in files2.items(): wr(f, h, rows)
wr(os.path.join(D2, '文面_W13.tsv'), H, add)
if nIn or not os.path.exists(os.path.join(W, '適用.tsv')): wr(os.path.join(W, '適用.tsv'), ['variantId', '元のID', 'ファイル', 'したこと'], [dict(zip(['variantId', '元のID', 'ファイル', 'したこと'], x)) for x in log])   # 2回目からは前のログ（置きかえの前後の文）を残す
print(f'APPLY_W13 置きかえ {nIn}・同じ {nSame}・足す {nNew}（文面_W13.tsv）・合計 {len(W13)}')
