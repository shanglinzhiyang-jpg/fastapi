# stepdiag2.json の、乱数の数がちがう球について、引いた関数の並び（capList）の差を出す（読むだけ）。
import json, sys, collections
j = json.load(open(sys.argv[1]))
sl = j['sl']; print('runs', {k: {kk: v[kk] for kk in ('steps', 'stepRand', 'hash')} for k, v in j['runs'].items()})
for pair, ds in j['diff'].items():
    a, b = pair.split('-')
    for d in ds:
        i = d['i']; ca = sl[a][i][3] if len(sl[a][i]) > 3 else []; cb = sl[b][i][3] if len(sl[b][i]) > 3 else []
        A = collections.Counter(ca); B = collections.Counter(cb)
        print(f'== {pair} step {i} side {d["side"]} r {d["r1"]}/{d["r2"]} frames {d["f1"]}/{d["f2"]}')
        print('  only/more in', a, dict(A - B)); print('  only/more in', b, dict(B - A))
