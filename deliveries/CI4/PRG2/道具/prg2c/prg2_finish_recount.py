# O57zh4d（114r）：P15 の指摘 1 の数（finishSame・finishDiff）を、まとめ役が別に数えなおす道具（判定に使わない。読むだけ）。書いた時刻は git の commit を見ること。
# 1035 の文面（engine.js の FINAL_RULES の文）の {finishPitch} の所を球種の名で取り出し、要求の球種の名（PT_N）と比べる。
# python3 -I prg2_finish_recount.py <headless の engine.js> <gz のフォルダ（h1〜h8.games.jsonl.gz）> <出力 json>
import re, json, gzip, collections, sys
eng = open(sys.argv[1], encoding='utf-8').read(); base = sys.argv[2].rstrip('/') + '/'; OUT = sys.argv[3]
S5 = ['TAN-01', 'TAN-11', 'XSEQ-10-1', 'XSEQ-10-2', 'XSEQ-10-3']; W3 = ['TSU-01', 'NIS-01', 'TAN-05']
tpl = {}
for tid in S5 + W3:
    m = re.search(r'\["%s","([^"]*)"\]' % re.escape(tid), eng); tpl[tid] = m.group(1) if m else None
PT = {'st': 'ストレート', 'sl': 'スライダー', 'cv': 'カーブ', 'fk': 'フォーク', 'ch': 'チェンジアップ', 'sh': 'シュート', 'ct': 'カットボール', 'sk': 'シンカー'}
names = sorted(PT.values(), key=len, reverse=True)
def rx(t):
    out = ''
    for p in re.split(r'(\{[A-Za-z]+\})', t):
        if p == '{finishPitch}': out += '(?P<fp>' + '|'.join(map(re.escape, names)) + ')'
        elif re.fullmatch(r'\{[A-Za-z]+\}', p): out += '.*?'
        else: out += re.escape(p)
    return re.compile(out)
R = {k: rx(v) for k, v in tpl.items() if v and '{finishPitch}' in v}
same, diff, tot, unk, per = (collections.Counter() for _ in range(5))
for i in range(1, 9):
    h = 'h%d' % i
    for line in gzip.open(base + h + '.games.jsonl.gz', 'rt'):
        g = json.loads(line)
        for r in g['rows']:
            req = r[7]; rq = PT.get(req[0]) if isinstance(req, list) and req else None
            for y in r[10]:
                vid = y[1]
                if vid not in R: continue
                tot[vid] += 1; m = R[vid].search(y[4] or '')
                if not m or not rq: unk[vid] += 1; continue
                if m.group('fp') == rq: same[vid] += 1; per[h + ':same5' if vid in S5 else h + ':same:' + vid] += 1
                else: diff[vid] += 1; per[h + ':diff:' + vid] += 1
o = {'tpl': tpl, 'finishSame': [sum(same[k] for k in S5), sum(tot[k] for k in S5)], 'finishSameUnk': sum(unk[k] for k in S5),
     'finishDiff': {k: [diff[k], tot[k], unk[k]] for k in W3}, 'perSeason': dict(per), 'same': dict(same), 'diff': dict(diff), 'tot': dict(tot)}
json.dump(o, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('FINISH_RECOUNT', json.dumps({'finishSame': o['finishSame'], 'unk': o['finishSameUnk'], 'finishDiff': o['finishDiff']}, ensure_ascii=False))
