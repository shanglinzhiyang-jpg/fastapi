# P15 の指摘 1・5・7 の数を O57zh4b の 8 シーズンの記録（gz）と辞書から数える（判定に使わない。読むだけ）。
# 使い方: python3 -I p15_counts.py <PRG2 のフォルダ> <出力 json>
import sys, json, gzip, re, os
from collections import Counter, defaultdict

P = sys.argv[1]; OUT = sys.argv[2]
R = os.path.join(P, '結果', 'prg2_O57zh4b')
src = open(os.path.join(P, '道具', 'prg2', 'tm_O53_99_zzci4r.js'), encoding='utf-8').read().split('\n')
line = next(l for l in src if l.startswith('const PRG2_NEW_VARIANTS'))
NV = json.loads(line[line.index('(') + 1: line.rindex(')')])
NVI = {v['variantId']: v for v in NV}

# 1035 の ゾーン：0〜8 は 3×3（0〜2 が高め・6〜8 が低め）、9〜12 はゾーンの外。PRG2_ZN（zzci4r 94 行）と同じ区分
HIGH = lambda z: z == 9 or 0 <= z <= 2
LOW = lambda z: z == 10 or 6 <= z <= 8
BAND = lambda z: (z // 3) if z < 9 else 3          # 1035 の duelBand
HWORD = re.compile(r'別の高さ|高さを変え|高さの異なる|高さの違う')

# 指摘1 の対象：新しい文面のうち、高さを変える語があり、requires に prevHigh／prevLow を持つ物
H6 = {}
for v in NV:
    req = set((v.get('requires') or '').replace(',', ' ').split())
    if HWORD.search(v['text']) and (req & {'prevHigh', 'prevLow'}):
        H6[v['variantId']] = 'prevHigh' if 'prevHigh' in req else 'prevLow'

res = {'H6': H6, 'seasons': {}}
tot = Counter()
for i in range(1, 9):
    f = os.path.join(R, 'raw', 'h%d.games.jsonl.gz' % i)
    meta = json.load(open(os.path.join(R, 'h%d.json' % i), encoding='utf-8'))
    mode = meta.get('mode')
    c = Counter(); byv = defaultdict(Counter); exc = Counter()
    with gzip.open(f, 'rt', encoding='utf-8') as fh:
        for ln in fh:
            g = json.loads(ln)
            for row in g.get('rows') or []:
                if not row:
                    continue
                rid, team, pa, n, side, forced, exception, req, ag, pitcher, reasons, before, style = (row + [None] * 13)[:13]
                rz = req[1] if isinstance(req, list) and len(req) > 1 and isinstance(req[1], int) else None
                az = ag[1] if isinstance(ag, list) and len(ag) > 1 and isinstance(ag[1], int) else None
                auto = not exception and not forced
                c['rows'] += 1
                if exception:
                    exc[str(exception)] += 1
                    if rz == 4: c['exc_req4'] += 1
                    if az == 4: c['exc_ag4'] += 1
                if forced:
                    c['forcedRows'] += 1
                hasReq = hasAg = False; reqCen = agCen = False
                for y in reasons or []:
                    mid, vid, phase, actor, full = y[0], y[1], y[2], y[3], y[4]
                    txt = full or ''
                    if phase == 'request': hasReq = True
                    if phase == 'agreement': hasAg = True
                    if re.search(r'中央|真ん中', txt):
                        if phase == 'request': reqCen = True
                        elif phase == 'agreement': agCen = True
                    if vid in H6:
                        k = H6[vid]
                        same = (rz is not None) and ((k == 'prevHigh' and HIGH(rz)) or (k == 'prevLow' and LOW(rz)))
                        byv[vid]['picked'] += 1
                        if rz is None: byv[vid]['noReq'] += 1
                        elif same: byv[vid]['sameBandPRG2'] += 1
                        if rz is not None and rz >= 9: byv[vid]['reqOutside'] += 1
                    if vid.startswith('COUNT-02-'):
                        c['count02'] += 1
                        if isinstance(before, list) and len(before) > 1 and before[1] == 2:
                            c['count02_two'] += 1
                if auto:
                    if hasReq:
                        c['autoReqRows'] += 1
                        if reqCen: c['autoReqCenterText'] += 1
                        if rz == 4: c['autoReqZone4'] += 1
                    if hasAg:
                        c['autoAgRows'] += 1
                        if agCen: c['autoAgCenterText'] += 1
                    if az == 4: c['autoAgZone4'] += 1
                    if rz is not None: c['autoRowsWithReq'] += 1
                    if az is not None: c['autoRowsWithAg'] += 1
    for k, v in c.items(): tot[k] += v
    res['seasons']['h%d' % i] = {'mode': mode, 'counts': dict(c), 'exception': dict(exc), 'h6': {k: dict(v) for k, v in byv.items()}}

agg6 = Counter()
for s in res['seasons'].values():
    for v in s['h6'].values():
        for k, n in v.items(): agg6[k] += n
res['h6Total'] = dict(agg6)
res['total'] = dict(tot)

# 指摘5：登録された新しい文面の形
pre = Counter(); tail = 0; preIds = []; tailIds = []
for v in NV:
    t = v['text']
    m = re.match(r'^(追い込んだ場面で、|ボール先行のカウントで、|ストライク先行のカウントで、)', t)
    if m: pre[m.group(1)] += 1; preIds.append(v['variantId'])
    if re.search(r'前の球は[^。]*だった。$', t): tail += 1; tailIds.append(v['variantId'])
res['form'] = {'newVariants': len(NV), 'countPrefix': dict(pre), 'countPrefixTotal': sum(pre.values()), 'prevTail': tail, 'prevTailIds': tailIds}
json.dump(res, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('P15_COUNTS', json.dumps({'H6': len(H6), 'h6Total': res['h6Total'], 'count02': tot['count02'], 'count02_two': tot['count02_two'], 'form': {k: res['form'][k] for k in ('newVariants', 'countPrefixTotal', 'countPrefix', 'prevTail')}}, ensure_ascii=False))
