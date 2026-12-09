# 納品114r（O57zh4d）の strict の中央の表を、8 シーズンの記録（gz）と季節の出力（h*.json）から数える（判定に使わない。読むだけ）。
# 使い方: python3 -I prg2_center114.py <gz と h*.json のフォルダ> <出力 json>
# 区画 4＝中央（1035 の lvCourse(4, side)。prg2_season.js の cen と同じ）。「自動」は監督の作戦の行（forced）でも例外の行でもない行。
# gz の rows は PRG2 の理由のある行だけ（例外の行と理由の無い行は seq にだけある）。そこで全部の行については
# 季節の道具の数（rows − center.rows ＝ 出力の無い例外の行 ＋ 例外でない行のうち要求か合意が区画 4）を使う。
import sys, json, gzip, os, re
from collections import Counter
D, OUT = sys.argv[1], sys.argv[2]
res = {}
for i in range(1, 9):
    h = 'h%d' % i
    meta = json.load(open(os.path.join(D, h + '.json'), encoding='utf-8')); a = meta['agg']
    c = Counter()
    with gzip.open(os.path.join(D, h + '.games.jsonl.gz'), 'rt', encoding='utf-8') as fh:
        for ln in fh:
            g = json.loads(ln)
            for s in g['seq']:
                c['seqRows'] += 1
                if s[2] != 0: c['seqExc'] += 1
            for row in g['rows']:
                if not row: continue
                rid, team, pa, n, side, forced, exc, req, ag, pitcher, reasons = row[:11]
                rz = req[1] if isinstance(req, list) and len(req) > 1 else None
                az = ag[1] if isinstance(ag, list) and len(ag) > 1 else None
                c['gzRows'] += 1
                if exc: c['gzExc'] += 1; continue
                if forced:
                    c['forcedRows'] += 1
                    if rz == 4 or az == 4: c['forcedZone4'] += 1
                    continue
                c['autoRows'] += 1
                if rz == 4: c['autoReqZone4'] += 1
                if az == 4: c['autoAgZone4'] += 1
                hasR = hasA = False; rDm = aDm = False
                for y in reasons or []:
                    t = y[4] or ''
                    if y[2] == 'request': hasR = True; rDm = rDm or ('ど真ん中' in t)
                    if y[2] == 'agreement': hasA = True; aDm = aDm or ('ど真ん中' in t)
                    if re.search(r'中央|真ん中', t): c['centerWord'] += 1
                    if 'ど真ん中' in t: c['doMannaka'] += 1
                if hasR: c['autoReqTextRows'] += 1; c['autoReqDoMannaka'] += rDm
                if hasA: c['autoAgTextRows'] += 1; c['autoAgDoMannaka'] += aDm
    cl = a['cls']; ce = a['center']
    allRows = a['rows']; excRows = cl['excRows']; excWithOut = cl['exc']
    nonExcZone4 = allRows - ce['rows'] - (excRows - excWithOut)
    res[h] = {'mode': meta['mode'], 'year': meta['year'], 'seed': meta['seed'], 'opts': meta.get('opts'), 'games': a['games'], 'lost': a['lost'],
              'allRows': allRows, 'excRows': excRows, 'excWithOutput': excWithOut, 'centerRows': ce['rows'], 'nonExcRows': allRows - excRows,
              'nonExcZone4': nonExcZone4, 'gz': dict(c)}
    print(h, meta['mode'], json.dumps(res[h]['gz'], ensure_ascii=False), 'all', allRows, 'exc', excRows, 'nonExcZone4', nonExcZone4)
json.dump(res, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
