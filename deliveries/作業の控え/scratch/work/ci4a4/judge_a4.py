# CI4 本体A-4 の判定（A4-T2〜A4-T10b）。計画 deliveries/CI4/本体A-4/CI4_BODY_A4_PLAN.md §2・§5（判定のしかたは試験の結果を見る前に書いた）。書いた時刻はファイルの保存の時刻を見ること。
# python3 -I judge_a4.py <out/ci4a4b>   （a/ がヘッドレスの列 ci4a4_a.sh、b/ がブラウザの列 ci4a4_b.sh の出力。前の版 152y・O57zf5、この版 152z・O57zf6）
import json, sys, os, statistics as stt
from collections import Counter
D = sys.argv[1]; A = os.path.join(D, 'a'); B = os.path.join(D, 'b')
res = []
def put(i, ok, why):
    s = 'PASS' if ok is True else 'FAIL' if ok is False else ok
    res.append((i, s)); print(i, s, json.dumps(why, ensure_ascii=False)[:1800])
def J(p):
    try: return json.load(open(p, encoding='utf-8'))
    except Exception: return None
def checks(j): return {c['id']: c for c in (j or {}).get('checks', [])}
def ST(c, i):
    if i not in c: return 'UNVERIFIED'
    x = c[i]['st']; return True if x == 'PASS' else False if x == 'FAIL' else x
def raw(p):
    try: return open(p, 'rb').read()
    except Exception: return None
def txt(p):
    try: return open(p, encoding='utf-8', errors='replace').read()
    except Exception: return ''
def cmpst(fa, fb, name):
    a, b = J(os.path.join(A, fa)), J(os.path.join(A, fb))
    if not (a and b): return None, {'出力が無い': [fa if not a else None, fb if not b else None]}
    if 'checks' not in a and 'reproduced' in a:  # n1（ci4_a3n1.js）は checks の形でない：判定＝reproduced（ログの N1 の行）と数の欄（第2回の判定で足した読み方。基準は同じ）
        K = ('reproduced', 'games', 'pitches', 'live', 'rebuilt', 'summaryGames')
        d = [(k, a.get(k), b.get(k)) for k in K if a.get(k) != b.get(k)]
        return not d, {'前の版': {k: a.get(k) for k in K}, 'この版': {k: b.get(k) for k in K}, 'ちがう欄': d}
    X, Y = {c['id']: c['st'] for c in a['checks']}, {c['id']: c['st'] for c in b['checks']}
    d = [(k, X.get(k), Y.get(k)) for k in sorted(set(X) | set(Y)) if X.get(k) != Y.get(k)]
    return not d, {'前の版': dict(Counter(X.values())), 'この版': dict(Counter(Y.values())), '合否がちがう': d}

# ---- A4-T2：書き出しに ci4m が無い・2回がバイト単位で同じ（前の版は ci4m があり2回がちがう）
E = {(v, k): raw(os.path.join(A, f'exp_{v}_{k}.live.json')) for v in ('152y', '152z') for k in (1, 2)}
if all(E.values()):
    def keys_with_diff(x, y):
        try: a, b = json.loads(x), json.loads(y)
        except Exception: return ['JSON でない']
        out = []
        def walk(p, u, w):
            if type(u) != type(w): out.append(p); return
            if isinstance(u, dict):
                for k in sorted(set(u) | set(w)):
                    if k not in u or k not in w: out.append(p + '.' + k)
                    else: walk(p + '.' + k, u[k], w[k])
            elif isinstance(u, list):
                if len(u) != len(w): out.append(p + '[len]')
                else:
                    for i, (s, t) in enumerate(zip(u, w)): walk(f'{p}[{i}]', s, t)
            elif u != w: out.append(p)
        walk('', a, b); return out[:20]
    hasM = {v: [b'"ci4m"' in E[(v, k)] for k in (1, 2)] for v in ('152y', '152z')}
    same = {v: E[(v, 1)] == E[(v, 2)] for v in ('152y', '152z')}
    diffK = {v: (keys_with_diff(E[(v, 1)], E[(v, 2)]) if not same[v] else []) for v in ('152y', '152z')}
    ex = {f'{v}_{k}': (checks(J(os.path.join(A, f'exp_{v}_{k}.json'))).get('A4-T2-export') or {}).get('v') for v in ('152y', '152z') for k in (1, 2)}
    before = any(hasM['152y']) and not same['152y']
    other = [k for k in diffK['152y'] if 'ci4m' not in k]
    put('A4-T2', (not any(hasM['152z'])) and same['152z'], {'ci4m がある': hasM, '2回がバイト単位で同じ': same, 'ちがう所（2回）': diffK, '前の版で直す前に起きていた（ci4m があり2回がちがう）': before, '前の版の ci4m のほかのちがい': other, '書き出しの要約': ex})
else:
    put('A4-T2', 'UNVERIFIED', {'出力が無い': [f'{v}_{k}' for (v, k), x in E.items() if not x]})

# ---- A4-T3・A4-T6b・A4-T9b（a4_<版>.json）
a4y, a4z = J(os.path.join(A, 'a4_152y.json')), J(os.path.join(A, 'a4_152z.json')); cy, cz = checks(a4y), checks(a4z)
if a4z:
    for i in ('A4-T3a', 'A4-T3b'): put(i + '（この版）', ST(cz, i), cz.get(i, {}).get('v'))
    ty, tz = (a4y or {}).get('data', {}).get('t3new') or {}, (a4z or {}).get('data', {}).get('t3new') or {}
    put('A4-T3(a) 試合の続きが前の版と同じ（状態の hash）', (tz.get('endHash') is not None and tz.get('endHash') == ty.get('endHash')) if a4y else 'UNVERIFIED', {'endHash 前の版・この版': [ty.get('endHash'), tz.get('endHash')], '書き出さずに続けた値': [ty.get('endHashNoExport'), tz.get('endHashNoExport')]})
    put('A4-T3 参考（前の版。判定に使わない）', 'INFO', {i: [cy.get(i, {}).get('st'), (cy.get(i, {}).get('v') or {}).get('afterResume')] for i in ('A4-T3a', 'A4-T3b')})
    put('A4-T6b（この版）', ST(cz, 'A4-T6b'), cz.get('A4-T6b', {}).get('v'))
    vy, vz = (a4y or {}).get('data', {}).get('t6b') or {}, (a4z or {}).get('data', {}).get('t6b') or {}
    put('A4-T6b manual＋cons の和が前の版と同じ（同じ種・同じ指示）', (vz.get('consPlusManual') is not None and vz.get('consPlusManual') == vy.get('consPlusManual') and vz.get('sent') == vy.get('sent')) if a4y else 'UNVERIFIED',
        {'manual＋cons 前の版・この版': [vy.get('consPlusManual'), vz.get('consPlusManual')], 'cons': [vy.get('cons'), vz.get('cons')], 'manual': [vy.get('manual'), vz.get('manual')], 'manualOther（この版）': vz.get('manualOther'), '送った指示': [vy.get('sent'), vz.get('sent')], '前の版の A4-T6b（判定に使わない）': cy.get('A4-T6b', {}).get('st')})
    for i in ('A4-T9b(a)', 'A4-T9b(b)'): put(i + '（この版）', ST(cz, i), cz.get(i, {}).get('v'))
    put('A4-T9b 参考（前の版。判定に使わない）', 'INFO', {i: cy.get(i, {}).get('st') for i in ('A4-T9b(a)', 'A4-T9b(b)')})
else:
    put('A4-T3・A4-T6b・A4-T9b', 'UNVERIFIED', '出力が無い（a4_152z.json）')

# ---- A4-T4（gc）
t4y, t4z = checks(J(os.path.join(A, 't4_152y.json'))), checks(J(os.path.join(A, 't4_152z.json')))
for i in ('A4-T4a', 'A4-T4a2'): put(i + '（この版）', ST(t4z, i), t4z.get(i, {}).get('v'))
put('A4-T4 参考（前の版。判定に使わない）', 'INFO', {i: [t4y.get(i, {}).get('st'), t4y.get(i, {}).get('v')] for i in ('A4-T4a', 'A4-T4a2')})

# ---- A4-T5
t5 = checks(J(os.path.join(A, 't5_152z.json'))); put('A4-T5', ST(t5, 'A4-T5'), t5.get('A4-T5', {}).get('v'))

# ---- A4-T7：same_hl・ci4_quick・fix2・memo・own2
sh = txt(os.path.join(A, 'same_hl.log'))
put('A4-T7 same_hl', ('SAME-ALL PASS' in sh) if sh else 'UNVERIFIED', [l for l in sh.splitlines() if l.startswith('{') or 'SAME-ALL' in l][-4:])
q = txt(os.path.join(A, 'qcmp22.txt')).strip().splitlines()
put('A4-T7 ci4_quick（ms を除くちがう所 0）', any(l.strip() == 'ちがう所 0' for l in q) if q else 'UNVERIFIED', q[-3:] if q else None)
for n in ('fix2', 'memo', 'own2'):
    ok, v = cmpst(f'{n}_152y.json', f'{n}_152z.json', n); put(f'A4-T7 {n} の合否が前の版と同じ', ok if ok is not None else 'UNVERIFIED', v)

# ---- A4-T8：ci4_shB（2004・2011、legacy・shadow・shadow・legacy）
u, v = J(os.path.join(A, 'shB_152y.json')), J(os.path.join(A, 'shB_152z.json'))
if u and v:
    K = ['state', 'rng', 'clock', 'save', 'ai1035', 'plog', 'done']; ok8 = True; rows = []
    for y in ('2004', '2011'):
        U = [r for r in u['data']['runs'] if str(r['y']) == y]; V = [r for r in v['data']['runs'] if str(r['y']) == y]
        if len(U) != 4 or len(V) != 4: ok8 = False; rows.append([y, '実行の数がちがう', len(U), len(V)]); continue
        for a, b in zip(U, V):
            d = [k for k in K if json.dumps(a.get(k)) != json.dumps(b.get(k))]; sa = a.get('summary') or {}; sb = b.get('summary') or {}; cv = sb.get('coverage') or {}
            okr = (not d) and a['mode'] == b['mode'] and sa.get('n') == sb.get('n') and b['ok'] and (b['mode'] == 'legacy' or (sb.get('err') == 0 and cv.get('rebuilt') == 0 and cv.get('dupKey') == 0))
            ok8 = ok8 and okr; rows.append([y, b['mode'], 'same' if not d else 'DIFF ' + ','.join(d), 'n', sa.get('n'), sb.get('n'), 'err', sb.get('err'), 'rebuilt', cv.get('rebuilt'), 'dupKey', cv.get('dupKey'), 'noN', cv.get('noN'), 'PASS' if okr else 'FAIL', 'ms', a.get('ms'), b.get('ms')])
    put('A4-T8', ok8, rows)
else:
    put('A4-T8', 'UNVERIFIED', {'出力が無い': [x for x, j in (('shB_152y', u), ('shB_152z', v)) if not j]})

# ---- A4-T9：n1・a3（t5・t5c）・shA2（t8 系）が前の版と同じ判定
for n in ('n1', 'a3', 'shA2'):
    ok, w = cmpst(f'{n}_152y.json', f'{n}_152z.json', n); put(f'A4-T9 {n} の判定が前の版と同じ', ok if ok is not None else 'UNVERIFIED', w)

# ---- A4-T10（ヘッドレス）：CPU 時間の5回の中央の比 ≦ 1.03（legacy・shadow のそれぞれ）
P = {(vv, m): [J(os.path.join(A, f'perf_{vv}_{m}_{k}.json')) for k in (1, 2, 3, 4, 5)] for vv in ('152y', '152z') for m in ('legacy', 'shadow')}
if all(all(x) for x in P.values()):
    ok10 = True; info = {}
    for m in ('legacy', 'shadow'):
        cy_, cz_ = [x['cpuMs'] for x in P[('152y', m)]], [x['cpuMs'] for x in P[('152z', m)]]
        my, mz = [x['ms'] for x in P[('152y', m)]], [x['ms'] for x in P[('152z', m)]]
        r = stt.median(cz_) / stt.median(cy_); ok10 = ok10 and r <= 1.03
        tu = [x.get('timeUs') for x in P[('152z', m)]]
        info[m] = {'CPU の中央の比（判定）': round(r, 4), 'CPU ms 前の版': [round(x) for x in cy_], 'CPU ms この版': [round(x) for x in cz_], '実時間の中央の比（参考）': round(stt.median(mz) / stt.median(my), 4), 'n': [x.get('n') for x in P[('152z', m)]], 'timeUs（参考）': tu}
    put('A4-T10 ヘッドレス（CPU 時間の5回の中央）', ok10, info)
else:
    put('A4-T10 ヘッドレス', 'UNVERIFIED', {f'{k[0]}_{k[1]}': [bool(x) for x in xs] for k, xs in P.items()})

# ---- A4-T6（ブラウザ）：止まったときの窓の案内の回数（縦 390・320）
for b in ('O57zf5', 'O57zf6'):
    c = checks(J(os.path.join(B, f'ui_{b}.json')))
    cnt = {}
    for w in ('390', '320'):
        x = c.get(f'A2-T10a[{w}]')
        sh_ = (x or {}).get('v', {}).get('shown') if x else None
        s = ' '.join([str(sh_.get('title', ''))] + [str(l) for l in (sh_.get('lines') or [])]) if isinstance(sh_, dict) else ''
        cnt[w] = {'st': x and x['st'], '「プレーの設定」の回数': s.count('プレーの設定') if s else None, 'lines': (sh_ or {}).get('lines') if isinstance(sh_, dict) else None}
    if b == 'O57zf6': put('A4-T6 止まったときの窓の案内が1回だけ（この版）', all(v_['「プレーの設定」の回数'] == 1 for v_ in cnt.values()) if c else 'UNVERIFIED', cnt)
    else: put('A4-T6 参考（前の版の案内の回数）', 'INFO', cnt)

# ---- A4-T10b（ブラウザ）：6回の中央。A2-T12 と同じ予算（O57ze7 に対して）＋GC のあとのヒープ ≦ O57ze7＋5MB
L = ['ze7', 'zf6', 'zf6sh', 'ze7b']; Kk = ['bootReadyMs', 'loadStateMs', 'saveMs', 'dayMs', 'frameMedianMs', 'heapAfterDaysMB']
PB = {b: [J(os.path.join(B, f'perf_{b}_{k}.json')) for k in range(1, 7)] for b in L}
if all(all(x) for x in PB.values()):
    md = {b: {k: stt.median([x['summary'][k] for x in PB[b]]) for k in Kk} for b in L}; Z, Lg, Sh = md['ze7'], md['zf6'], md['zf6sh']
    lim = {'bootReadyMs': ('×', 1.05), 'loadStateMs': ('×', 1.05), 'saveMs': ('×', 1.05), 'dayMs': ('×', 1.02), 'frameMedianMs': ('×', 1.10), 'heapAfterDaysMB': ('+', 5)}
    okf = lambda X, k, base: X[k] <= base[k] * lim[k][1] if lim[k][0] == '×' else X[k] <= base[k] + lim[k][1]
    items = {k: okf(Lg, k, Z) for k in Kk}; same = {k: okf(md['ze7b'], k, Z) for k in Kk}
    put('A4-T10b ブラウザ legacy の予算（6回の中央）', all(items.values()), {'項目': items, '中央': md, '同じ版どうし（ze7b が ze7 の予算の内か。測りの幅）': same, '予算の外れた項目のうち同じ版どうしでも外れる（この測りでは見分けられない）': [k for k in Kk if not items[k] and not same[k]], '6回の値': {b: {k: [x['summary'][k] for x in PB[b]] for k in Kk} for b in L}, 'errors': {b: [e for x in PB[b] for e in x['summary'].get('errors', [])] for b in L}})
    put('A4-T10b ブラウザ shadow の1フレームの間隔 ≦ legacy×1.10', Sh['frameMedianMs'] <= Lg['frameMedianMs'] * 1.10, {'shadow': Sh['frameMedianMs'], 'legacy': Lg['frameMedianMs'], '比': round(Sh['frameMedianMs'] / Lg['frameMedianMs'], 3) if Lg['frameMedianMs'] else None})
else:
    put('A4-T10b ブラウザ', 'UNVERIFIED', {b: [bool(x) for x in v_] for b, v_ in PB.items()})
L5 = ['ze7', 'zf6', 'zf6sh', 'ze7b', 'zf5']
G = {b: [J(os.path.join(B, f'gc_{b}_{k}.json')) for k in range(1, 7)] for b in L5}
if all(all(G[b]) for b in L5[:4]):
    hm = {b: stt.median([x['summary']['heapAfterGCMB'] for x in G[b]]) for b in L5 if all(G[b])}
    put('A4-T10b ブラウザ GC のあとのヒープ（6回の中央） legacy ≦ O57ze7＋5MB', hm['zf6'] <= hm['ze7'] + 5, {'中央 MB': hm, '同じ版どうしの差（ze7b−ze7）': round(hm['ze7b'] - hm['ze7'], 2), 'shadow−legacy': round(hm['zf6sh'] - hm['zf6'], 2), '参考 前の版 O57zf5（A4-T4(b)。判定に使わない）': hm.get('zf5')})
else:
    put('A4-T10b ブラウザ GC のあとのヒープ', 'UNVERIFIED', {b: [bool(x) for x in v_] for b, v_ in G.items()})

print('まとめ', json.dumps({s: [i for i, x in res if x == s] for s in ('PASS', 'FAIL', 'UNVERIFIED')}, ensure_ascii=False))
