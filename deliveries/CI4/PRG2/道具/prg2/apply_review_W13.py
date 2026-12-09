#!/usr/bin/env python3
# CI4 PRG2 PRG-2（計画 §10 D33）：W13 の審査（結果/prg2_review/審査_W13_R.tsv・審査_W13_S.tsv）を 辞書/新2 の文面に当てる。何度当てても同じ（冪等）。
#  ・drop：同じ ID の行を 文面_*.tsv から消す。
#  ・fix：同じ ID の行の text だけを審査の「直した文」に置きかえる（meaningId・tier・form・tone・requires は変えない）。
#  ・ok：何もしない。審査の行が辞書に無い・判定が知らない値なら止める。
#  直した文も門の版5 にかける（このあとの prg2_gate_check2.py。落ちたら落ちたまま。書きなおしの書きなおしはしない）。
#  ログ：辞書/下書き2/W13/審査_適用.tsv。書いた時刻はファイルの保存の時刻を見ること。
# python3 -I apply_review_W13.py <PRG2 の dir>
import sys, os, glob
P = sys.argv[1]; D2 = os.path.join(P, '辞書', '新2'); RV = os.path.join(P, '結果', 'prg2_review'); W = os.path.join(P, '辞書', '下書き2', 'W13')


def rd(p):
    L = open(p, encoding='utf-8').read().split('\n'); h = L[0].split('\t'); rows = []
    for s in L[1:]:
        if not s: continue
        c = s.split('\t'); rows.append({k: (c[i] if i < len(c) else '') for i, k in enumerate(h)})
    return h, rows


def wr(p, h, rows): open(p, 'w', encoding='utf-8').write('\t'.join(h) + '\n' + ''.join('\t'.join(r.get(k, '') for k in h) + '\n' for r in rows))


rev = {}
for f in ('審査_W13_R.tsv', '審査_W13_S.tsv'):
    _, rows = rd(os.path.join(RV, f))
    for r in rows:
        v, j = r['variantId'], r['判定']
        if j not in ('ok', 'fix', 'drop'): raise SystemExit(f'STOP 判定が知らない値：{v} {j}')
        if v in rev: raise SystemExit(f'STOP 審査の行が二重：{v}')
        if j == 'fix' and not r.get('直した文', '').strip(): raise SystemExit(f'STOP fix なのに直した文が無い：{v}')
        rev[v] = (j, r.get('直した文', '').strip(), r.get('観点', ''), r.get('理由', ''), f)
files = {f: rd(f) for f in sorted(glob.glob(os.path.join(D2, '文面_*.tsv')))}
where = {}
for f, (h, rows) in files.items():
    for r in rows: where.setdefault(r['variantId'], []).append(f)
gone = {v for v, (j, *_) in rev.items() if j == 'drop'}
log = []; nDrop = nFix = nSame = 0
for v, (j, new, kan, why, src) in rev.items():
    if j == 'ok': continue
    fs = where.get(v, [])
    if len(fs) > 1: raise SystemExit(f'STOP 同じ ID が2つのファイルにある：{v} {fs}')
    if not fs:
        if j == 'drop' and os.path.exists(os.path.join(W, '審査_適用.tsv')) and v in open(os.path.join(W, '審査_適用.tsv'), encoding='utf-8').read(): nSame += 1; continue   # 前の回に消した
        raise SystemExit(f'STOP 審査の行が辞書に無い：{v}')
    h, rows = files[fs[0]]
    if j == 'drop':
        old = [r for r in rows if r['variantId'] == v][0]
        files[fs[0]] = (h, [r for r in rows if r['variantId'] != v]); nDrop += 1
        log.append(['消した', v, kan, os.path.basename(fs[0]), old['text'], '', why, src])
    else:
        r = [r for r in rows if r['variantId'] == v][0]
        if r['text'] == new: nSame += 1; continue
        log.append(['直した', v, kan, os.path.basename(fs[0]), r['text'], new, why, src]); r['text'] = new; nFix += 1
for f, (h, rows) in files.items(): wr(f, h, rows)
lp = os.path.join(W, '審査_適用.tsv')
if log:
    prev = open(lp, encoding='utf-8').read() if os.path.exists(lp) else '処理\tvariantId\t観点\tファイル\t前の文\t後の文\t審査の理由\t審査のファイル\n'
    open(lp, 'w', encoding='utf-8').write(prev + ''.join('\t'.join(x) + '\n' for x in log))
cnt = {}
for j, *_ in rev.values(): cnt[j] = cnt.get(j, 0) + 1
print('APPLY_REVIEW_W13', '審査', cnt, '消した', nDrop, '直した', nFix, '前の回に当てずみ', nSame)
