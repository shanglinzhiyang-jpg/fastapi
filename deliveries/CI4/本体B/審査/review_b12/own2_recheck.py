# B12-T11 審査：own2 の合否を 159（out/b2b5/a、2.2b-5 の列）と 160（out/ci4b12/t/a）で比べなおす。読むだけ。
# python3 -I own2_recheck.py <own2_159.json> <own2_160.json>
import json, sys
a = json.load(open(sys.argv[1])); b = json.load(open(sys.argv[2]))
def st(d):
    L = d.get('checks') or d.get('results') or []
    return {(c.get('id') or c.get('name')): (c.get('st') or c.get('status')) for c in L}
A, B = st(a), st(b)
print('159', sorted(A.items())); print('160', sorted(B.items()))
print('合否がちがう', [(k, A.get(k), B.get(k)) for k in sorted(set(A) | set(B)) if A.get(k) != B.get(k)])
