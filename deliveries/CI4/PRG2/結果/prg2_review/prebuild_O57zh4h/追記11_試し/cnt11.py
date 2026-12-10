# 追記 11 の試し（読むだけ）：審査 7 回目の軽 3・軽 4 の数え方で、chk7 の書き出し（g10・g11）をくらべる
import json, sys, re
def f(p):
    d = json.load(open(p)); o = dict(rows=0, reqEnd2=0, stk2=0, req2=0, nage=0, nageV=set(), nageAgChg=0, nageAll=0)
    for x in d['rows']:
        o['rows'] += 1
        sh = [y for y in x['sh'] if not y['h']]
        if sum(1 for y in sh if y['t'].endswith('要求する。')) >= 2: o['reqEnd2'] += 1
        if sum(1 for y in sh if re.search('ストライクが?先行', y['t'])) >= 2: o['stk2'] += 1
        if sum(1 for y in sh if '要求' in y['t']) >= 2: o['req2'] += 1
        chg = x['req'] != x['ag']
        for y in sh:
            if y['ph'] != 'request': continue
            if re.search('投げ(る|て)', y['t']):
                o['nage'] += 1; o['nageV'].add(y['v']); o['nageAgChg'] += chg
            if '投げ' in y['t']: o['nageAll'] += 1
    o['nageV'] = len(o['nageV']); return o
for p in sys.argv[1:]: print(p.split('/')[-1], json.dumps(f(p)))
