# CI4 第2段.2a E-T2(b)：ci4_quick.js の答え（6つの命令）を2つの版で比べる。比べない欄は、命令ごとの時間 ms（ci4_quick が足す欄＝/<命令>/ms と、
#   ヘッドレスの API が答えの上に足す欄＝/<命令>/r/ms）だけ（計画 CI4_S2_2_PLAN.md の E-T2(b)。第2段.1 D-T2(b) の対策）。版 v も比べる。
# 使い方：python3 -I qcmp22.py <元の quick.json> <新しい quick.json>
import json, sys, copy
a, b = (json.load(open(f, encoding='utf-8')) for f in sys.argv[1:3])
def strip(d):
    d = copy.deepcopy(d); n = 0
    for k, v in d.items():
        if isinstance(v, dict):
            if 'ms' in v: v.pop('ms'); n += 1
            r = v.get('r')
            if isinstance(r, dict) and 'ms' in r: r.pop('ms'); n += 1
    return d, n
sa, na = strip(a); sb, nb = strip(b)
print('命令', sorted(k for k in a if isinstance(a[k], dict)))
print('除いた ms の数', na, nb)
def ver(d):
    return {k: (v.get('r') or {}).get('v') for k, v in d.items() if isinstance(v, dict) and isinstance(v.get('r'), dict) and 'v' in v['r']}
print('版 v（元）', ver(a)); print('版 v（新）', ver(b))
diff = []
def walk(x, y, p):
    if type(x) != type(y): diff.append(p); return
    if isinstance(x, dict):
        for k in set(x) | set(y):
            if k not in x or k not in y: diff.append(p + '/' + k)
            else: walk(x[k], y[k], p + '/' + k)
    elif isinstance(x, list):
        if len(x) != len(y): diff.append(p + '[len]'); return
        for i, (u, v) in enumerate(zip(x, y)): walk(u, v, p + '[%d]' % i)
    elif x != y: diff.append(p)
walk(sa, sb, '')
print('ちがう所', len(diff)); [print(' ', d) for d in diff[:30]]
ok = not diff and na == nb and na > 0 and all(isinstance(a[k], dict) and a[k].get('ok') for k in a if isinstance(a[k], dict))
print('E-T2(b)', 'PASS' if ok else 'FAIL')
