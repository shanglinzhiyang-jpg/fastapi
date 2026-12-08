# CI4 第2段.2c-2：L-T4〜L-T7 の判定（計画 CI4_S2_2c2_PLAN.md §2・§4。基準は試験の前に決めた）。ci4k_ui8.js の出力4つ（前の版1・この版1・前の版2・この版2）を読む。
# python3 -I judge_c2.py <old1.json> <new1.json> <old2.json> <new2.json>。合否は1回目の組で決め、2回目の組でも同じ判定になることを確かめる。書いた時刻はファイルの保存の時刻を見ること。
import json, sys
o1, n1, o2, n2 = [json.load(open(f))['data'] for f in sys.argv[1:5]]
VIEWS = ['390_all', '390_ai', '320_all', '320_ai']; SHORT = {('plog', 0), ('plog', 1), ('bat', 0)}
def tabs(d, v): return {(t['id'], t['table']): t for t in d.get(v, {}).get('tables', [])}
def vis(d, v): return {k: t for k, t in tabs(d, v).items() if (t.get('firstW') or 0) > 0}
out = []
def put(i, ok, why): out.append((i, ok, why)); print(('PASS' if ok is True else 'FAIL' if ok is False else str(ok)), i, why)
# L-T4
days = [d.get('days') for d in (o1, n1, o2, n2)]; okd = all(x == days[0] for x in days)
hs = {}
for v in VIEWS:
    for d in (o1, n1, o2, n2):
        for k, t in tabs(d, v).items(): hs.setdefault((v, k), set()).add(t['cellHash'])
bad = [k for k, s in hs.items() if len(s) != 1]
lt4 = okd and not bad
put('L-T4', lt4, {'days': days[0], 'daysSame': okd, 'tables': len(hs), 'hashNotSame': [list(map(str, k)) for k in bad][:8]})
def lt5(old, new):
    r = {}
    for v in VIEWS:
        O, N = vis(old, v), vis(new, v)
        a = all((k in SHORT) == bool(t.get('short1')) for k, t in N.items())
        b = all(t['slack2'] <= 1.0 for t in N.values() if t.get('short1'))
        c = all(N[k]['colW'] <= 0.92 * O[k]['colW'] for k in [('plog', 1), ('bat', 0)] if k in N and k in O)
        dd = all(N[k]['colW'] <= O[k]['colW'] + 0.5 for k in N if k in O)
        e = all(abs(N[k]['colW'] - O[k]['colW']) <= 0.5 for k in N if k in O and not N[k].get('short1'))
        same_set = set(N) == set(O)
        r[v] = {'a': a, 'b': b, 'c': c, 'd': dd, 'e': e, 'sameVisible': same_set,
                'w': {f'{k[0]}{k[1]}': [O[k]['colW'] if k in O else None, N[k]['colW'], N[k]['slack2'], 'S' if N[k].get('short1') else '-'] for k in N}}
    return r
def lt6(old, new):
    r = {}
    for v in VIEWS:
        N, O = vis(new, v), tabs(old, v)
        a = sum(t.get('split', 0) for t in N.values()) == 0
        b = all((t.get('minFont') is None) or t['minFont'] >= 11 for t in N.values())
        c = all(not cl.get('of') for t in N.values() for cl in t.get('cells', []))
        forms = [cl['form'] for t in N.values() for cl in t.get('cells', []) if cl.get('form')]
        dd = all(f.get('vis') and f.get('inside') for f in forms)
        e = all(O.get(k, {}).get('cellHash') == t['cellHash'] for k, t in tabs(new, v).items())
        r[v] = {'a': a, 'b': b, 'c': c, 'd': dd, 'e': e, 'forms': len(forms), 'formsBelow': sum(1 for f in forms if f.get('below')), 'minFont': min([t['minFont'] for t in N.values() if t.get('minFont')] or [None])}
    return r
def lt7(d):
    r = {}
    for v in VIEWS:
        N = vis(d, v)
        a = all(bool(t.get('hint')) == bool(t.get('scroll')) for t in N.values())
        b = all(t.get('sticky') for t in N.values())
        hold = {f'{k[0]}{k[1]}': t.get('hold') for k, t in N.items() if t.get('scroll')}
        r[v] = {'a': a, 'b': b, 'scroll': [f'{k[0]}{k[1]}' for k, t in N.items() if t.get('scroll')], 'hint': [f'{k[0]}{k[1]}' for k, t in N.items() if t.get('hint')], 'hold': hold}
    return r
allok = lambda r, keys: all(r[v][k] for v in r for k in keys)
if not lt4:
    put('L-T5', '判定できない', 'L-T4 が満たされない'); put('L-T6', '判定できない', 'L-T4 が満たされない'); put('L-T7', '判定できない', 'L-T4 が満たされない')
else:
    r1, r2 = lt5(o1, n1), lt5(o2, n2)
    strip = lambda r: {v: {k: x for k, x in r[v].items() if k != 'w'} for v in r}
    for key in 'abcde':
        put(f'L-T5({key})', allok(r1, [key]) and strip(r1) == strip(r2), {v: r1[v][key] for v in VIEWS})
    put('L-T5 値', None, {v: r1[v]['w'] for v in VIEWS}); put('L-T5 2回目の組と同じ判定', strip(r1) == strip(r2), {'sameVisible': {v: r1[v]['sameVisible'] for v in VIEWS}})
    s1, s2 = lt6(o1, n1), lt6(o2, n2)
    for key in 'abcde':
        put(f'L-T6({key})', allok(s1, [key]) and all(s1[v][key] == s2[v][key] for v in VIEWS), {v: s1[v][key] for v in VIEWS})
    put('L-T6 値', None, {v: {k: s1[v][k] for k in ('forms', 'formsBelow', 'minFont')} for v in VIEWS})
    t1, t2 = lt7(n1), lt7(n2)
    for key in 'ab':
        put(f'L-T7({key})', allok(t1, [key]) and all(t1[v][key] == t2[v][key] for v in VIEWS), {v: t1[v][key] for v in VIEWS})
    put('L-T7 値（この版）', None, {v: {k: t1[v][k] for k in ('scroll', 'hint', 'hold')} for v in VIEWS})
    put('L-T7 参考（前の版）', None, {v: {k: lt7(o1)[v][k] for k in ('a', 'b', 'scroll', 'hint')} for v in VIEWS})
print('JUDGE_C2_DONE')
