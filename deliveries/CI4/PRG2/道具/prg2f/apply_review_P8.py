#!/usr/bin/env python3
# CI4 PRG2 PRG-2（計画 §10 D36）：O57zh4 の P8（結果/prg2_review/P8_O57zh4/p8_review.json。4 人の審査役）で指摘された文面を、辞書/新・辞書/新2 の文面_*.tsv から消す。
#  ・消す物：事実の誤り（factualIds）・不自然（unnaturalIds）・水増し（dupIds）の全部と、PRG-1 の P8 で水増しとされたのに残っていた 3（LEFT_PRG1）。
#  ・書きなおしはしない（D36）。意味の行（意味_*.tsv）は消さない（文面が門を通らない意味は、組み立ての門が意味コードに数えない）。
#  ・何度当てても同じ（冪等）：辞書に無い ID は、前の回のログにあれば飛ばし、無ければ止める。同じ ID が 2 つのファイルにあれば止める。
#  ログ：辞書/下書き2/P8/審査_適用.tsv。書いた時刻はファイルの保存の時刻を見ること。
# python3 -I apply_review_P8.py <PRG2 の dir>
import sys, os, glob, json
P = sys.argv[1]
RV = os.path.join(P, '結果', 'prg2_review', 'P8_O57zh4', 'p8_review.json')
W = os.path.join(P, '辞書', '下書き2', 'P8'); LP = os.path.join(W, '審査_適用.tsv')
LEFT_PRG1 = ['R.abe_01_finish_shortcut/3', 'G.retain_once/2', 'G.retain_twice/1']   # PRG-1 の P8 の水増しの指摘のうち、辞書/新 に残っていた物


def rd(p):
    L = open(p, encoding='utf-8').read().split('\n'); h = L[0].split('\t'); rows = []
    for s in L[1:]:
        if not s: continue
        c = s.split('\t'); rows.append({k: (c[i] if i < len(c) else '') for i, k in enumerate(h)})
    return h, rows


def wr(p, h, rows): open(p, 'w', encoding='utf-8').write('\t'.join(h) + '\n' + ''.join('\t'.join(r.get(k, '') for k in h) + '\n' for r in rows))


d = json.load(open(RV, encoding='utf-8'))
if d.get('verdict') != 'fix' or d.get('n', 0) < 300: raise SystemExit('STOP p8_review.json が O57zh4 の審査（fix・n≧300）でない')
cat = {}
for k, name in (('factualIds', '事実の誤り'), ('unnaturalIds', '不自然'), ('dupIds', '水増し')):
    for v in d.get(k) or []: cat.setdefault(v, []).append(name)
for v in LEFT_PRG1: cat.setdefault(v, []).append('PRG-1 の P8 の水増しの残り')
if len(d.get('factualIds') or []) != d['factualErrors'] or len(d.get('unnaturalIds') or []) != d['unnatural'] or len(d.get('dupIds') or []) != d['dupVariants']:
    raise SystemExit('STOP p8_review.json の ID の数と数の欄が合わない')
files = {f: rd(f) for dn in ('新', '新2') for f in sorted(glob.glob(os.path.join(P, '辞書', dn, '文面_*.tsv')))}
where = {}
for f, (h, rows) in files.items():
    for r in rows: where.setdefault(r['variantId'], []).append(f)
done = open(LP, encoding='utf-8').read() if os.path.exists(LP) else ''
log = []; nDrop = nSame = 0
for v in sorted(cat):
    fs = where.get(v, [])
    if len(fs) > 1: raise SystemExit(f'STOP 同じ ID が2つのファイルにある：{v} {fs}')
    if not fs:
        if ('\t' + v + '\t') in done: nSame += 1; continue   # 前の回に消した
        raise SystemExit(f'STOP 審査の ID が辞書に無い：{v}')
    h, rows = files[fs[0]]
    old = [r for r in rows if r['variantId'] == v][0]
    files[fs[0]] = (h, [r for r in rows if r['variantId'] != v]); nDrop += 1
    log.append(['消した', v, '・'.join(cat[v]), os.path.relpath(fs[0], os.path.join(P, '辞書')), old['text']])
for f, (h, rows) in files.items(): wr(f, h, rows)
if log:
    os.makedirs(W, exist_ok=True)
    prev = done or '処理\tvariantId\t審査の区分\tファイル\t消した文\n'
    open(LP, 'w', encoding='utf-8').write(prev + ''.join('\t'.join(x) + '\n' for x in log))
print('APPLY_REVIEW_P8', '審査の ID', len(cat), '消した', nDrop, '前の回に当てずみ', nSame)
