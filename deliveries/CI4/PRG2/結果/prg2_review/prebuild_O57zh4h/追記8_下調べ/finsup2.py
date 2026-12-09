# 追記 8 の下調べ（読むだけ）：新しい文面のうち「終わりの主張」の語（打ち取る・仕留める・決めにいく・決着をつける）を持つ物を、
# 同じ規則の 1035 の既存の文面が同じ種類の語を持つか（規則の意味に支えがあるか）と、requires が計画「決着」を式で保証するかで分ける。
import csv, glob, os, re, sys, json
D = sys.argv[1]
FIN = re.compile(r'打ち取|仕留め|決めにいく|決めに行|決めにかか|決着をつけ|早期決着|勝負を決め|早めに決着|決着を狙')
OSUP = re.compile(r'アウトを狙|アウトにしやすい|アウトが重要|で勝負する|へ移行する')
rd = lambda p: list(csv.DictReader(open(p, encoding='utf-8'), delimiter='\t'))
old = {}
for r in rd(os.path.join(D, '既存の文面.tsv')): old.setdefault(r['meaningId'][2:], []).append(r['text'])
anchor = {}; mreq = {}; drop = set()
for d in sorted(glob.glob(os.path.join(D, '新*'))):
    for p in glob.glob(os.path.join(d, '意味_*.tsv')):
        for r in rd(p): anchor[r['meaningId']] = r.get('anchor', ''); mreq[r['meaningId']] = r.get('requires', '') or ''
    for p in glob.glob(os.path.join(d, '上書き_*.tsv')):
        for r in rd(p):
            if r.get('action') == 'drop': drop.add(r['variantId'])
out = []
for d in sorted(glob.glob(os.path.join(D, '新*'))):
    for p in sorted(glob.glob(os.path.join(d, '文面_*.tsv'))):
        for r in rd(p):
            v = r['variantId']
            if v in drop or not FIN.search(r['text']): continue
            mid = r['meaningId']; rule = mid[2:] if mid.startswith('R.') else anchor.get(mid, '')
            ot = old.get(rule, []); sup = any(FIN.search(t) or OSUP.search(t) for t in ot)
            req = [x for x in ((r.get('requires') or '') + ',' + mreq.get(mid, '')).split(',') if x]
            safe = any(x in ('two',) or re.fullmatch(r'cnt=\d-2', x) or re.fullmatch(r'cnt=[23]-\d', x) for x in req)
            out.append(dict(dir=os.path.basename(d), v=v, rule=rule, req=','.join(req), sup=sup, safe=safe, text=r['text'], old=(ot[0] if ot else '')))
ns = [o for o in out if not o['sup'] and not o['safe']]
print('fin', len(out), 'supported', sum(o['sup'] for o in out), 'safeReq', sum(o['safe'] for o in out), 'unsupported&unsafe', len(ns))
for o in ns: print('\t'.join([o['dir'], o['v'], o['req'] or '-', o['text'], '｜1035：' + o['old'][:40]]))
json.dump(out, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
