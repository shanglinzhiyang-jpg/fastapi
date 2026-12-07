# CI4 第3段.1 の判定（S3-T2〜S3-T9）。計画 CI4_S3_1_PLAN.md §2・§6.6（判定のしかたは試験の結果を見る前に書いた）。書いた時刻はファイルの保存の時刻を見ること。
# python3 -I judge_s31.py <out/s31t>   （a/ がヘッドレスの列、b/ がブラウザの列の出力）
import json, sys, os, re, statistics as stt
D = sys.argv[1]; A = os.path.join(D, 'a'); B = os.path.join(D, 'b')
res = []
def put(i, ok, why):
    s = 'PASS' if ok is True else 'FAIL' if ok is False else ok
    res.append((i, s)); print(i, s, json.dumps(why, ensure_ascii=False)[:1500])
def J(p):
    try: return json.load(open(p, encoding='utf-8'))
    except Exception as e: return None
def checks(p):
    j = J(p); return {c['id']: c for c in (j or {}).get('checks', [])}, j
def ST(c, i):
    if i not in c: return 'UNVERIFIED'
    x = c[i]['st']; return True if x == 'PASS' else False if x == 'FAIL' else x
def lastjson(p):
    try: L = [l for l in open(p, encoding='utf-8', errors='replace') if l.startswith('{') and '"hash"' in l]
    except Exception: return None
    return json.loads(L[-1]) if L else None

# ---- S3-T2・S3-T7・S3-T8（ヘッドレス）：s31_t2 を 152x・152y の順に2回
T2 = {(b, k): J(os.path.join(A, f't2_{b}_{k}.json')) for b in ('152x', '152y') for k in (1, 2)}
if all(T2.values()):
    yrs = [r['y'] for r in T2[('152x', 1)]['runs']]
    def row(b, k, y): return next(r for r in T2[(b, k)]['runs'] if r['y'] == y)
    F_A = ['saveX']; F_B = ['gsHash', 'tables']; F_C = ['rng', 'clock', 'ai1035', 'state', 'done']
    def same(fields, y, k):
        o, n = row('152x', k, y), row('152y', k, y); bad = []
        for f in fields:
            vo = o['plog'][f] if f in ('gsHash', 'tables') else o[f]; vn = n['plog'][f] if f in ('gsHash', 'tables') else n[f]
            if vo != vn: bad.append([f, vo, vn])
        return bad
    for part, fields in (('a', F_A), ('b', F_B), ('c', F_C)):
        bad = {f'{y}_{k}': same(fields, y, k) for y in yrs for k in (1, 2)}
        put(f'S3-T2({part})', all(not v for v in bad.values()), {'比べた欄': fields, 'ちがい': {k: v for k, v in bad.items() if v}})
    det = {y: [row('152y', 1, y)[f] == row('152y', 2, y)[f] for f in ('saveX', 'saveFull', 'state')] for y in yrs}
    put('S3-T2 参考（同じ版の2回が同じ。判定に使わない）', 'INFO', det)
    errs = {f'{b}_{k}_{r["y"]}': r['engineErrors'] for (b, k), j in T2.items() for r in j['runs']}
    put('S3-T2 参考（エンジンの誤り）', 'INFO', errs)
    # S3-T7：1シーズン（2004 年）の N.plog の増えた分 ≦ 1球 4 バイト＋1試合 30 バイト（1回目の組で決める。2回目も書く）
    for k in (1, 2):
        o, n = row('152x', k, '2004'), row('152y', k, '2004'); Y = n['plog']['years']['2004']
        lim = 4 * Y['pitches'] + 30 * Y['games']; inc = n['size']['plog'] - o['size']['plog']
        v = {'増えた分': inc, '上限': lim, '球': Y['pitches'], '試合': Y['games'], '足した欄だけ（全部−除いた物）': n['size']['plog'] - n['size']['plogX'],
             'セーブ 前→後': [o['size']['save'], n['size']['save']], 'セーブ gzip 前→後': [o['size']['saveGz'], n['size']['saveGz']], 'plog gzip 前→後': [o['size']['plogGz'], n['size']['plogGz']]}
        if k == 1: put('S3-T7 1シーズン', inc <= lim, v)
        else: put('S3-T7 1シーズン（2回目・参考）', 'INFO', v)
    for y in yrs:
        n = row('152y', 1, y); put(f'S3-T7 参考 {y} 足した欄の数え（x を持つ試合／試合・長さの誤り）', 'INFO', {k: [v['withX'], v['games'], v['lenBad'], v['xb']] for k, v in n['plog']['years'].items()})
    # S3-T8（ヘッドレス）：2回ずつの合計の比 ≦ 1.03（年ごとの比は参考）
    tot = {b: sum(row(b, k, y)['ms'] for k in (1, 2) for y in yrs) for b in ('152x', '152y')}
    per = {y: round(sum(row('152y', k, y)['ms'] for k in (1, 2)) / sum(row('152x', k, y)['ms'] for k in (1, 2)), 4) for y in yrs}
    put('S3-T8 ヘッドレス（2回ずつ・2年の合計の比）', tot['152y'] <= tot['152x'] * 1.03, {'合計 ms': tot, '比': round(tot['152y'] / tot['152x'], 4), '年ごとの比': per, '各回 ms': {f'{b}_{k}': [row(b, k, y)['ms'] for y in yrs] for (b, k) in T2}})
else:
    put('S3-T2・S3-T7・S3-T8 ヘッドレス', 'UNVERIFIED', {'出力が無い': [f'{b}_{k}' for (b, k), j in T2.items() if not j]})

# S3-T2(d)：same_hl
try: sh = open(os.path.join(A, 'same_hl.log'), encoding='utf-8', errors='replace').read()
except Exception: sh = ''
put('S3-T2(d) same_hl', 'SAME-ALL PASS' in sh if sh else 'UNVERIFIED', [l for l in sh.splitlines() if l.startswith('{') or 'SAME-ALL' in l])

# ---- S3-T4・S3-T9(a)
for m in ('legacy', 'shadow', 'phys'):
    c, j = checks(os.path.join(A, f't4_{m}.json'))
    if not c: put(f'S3-T4 {m}', 'UNVERIFIED', '出力が無い'); continue
    if m == 'legacy':
        for i in ('S3-T4a', 'S3-T4b', 'S3-T4c'): put(i, ST(c, i), c.get(i, {}).get('v'))
    else:
        put(f'S3-T9(a) {m}（S3-T4a）', ST(c, 'S3-T4a'), c.get('S3-T4a', {}).get('v'))
# ---- S3-T5・S3-T6
c5, _ = checks(os.path.join(A, 't5.json')); c6, _ = checks(os.path.join(A, 't6.json'))
for i in ('S3-T5a1', 'S3-T5a2', 'S3-T5b', 'S3-T5c'): put(i, ST(c5, i), c5.get(i, {}).get('v'))
for i in ('S3-T6a', 'S3-T6b1', 'S3-T6b2'): put(i, ST(c6, i), c6.get(i, {}).get('v'))
put('S3-T6b-mid', ST(c5, 'S3-T6b-mid'), c5.get('S3-T6b-mid', {}).get('v'))
# ---- S3-T9(b)・S3-T7（2年）
c9, _ = checks(os.path.join(A, 't9b.json'))
if c9:
    put('S3-T9(b)', all(c9.get(f'S3-T9b-{n}', {}).get('st') == 'PASS' for n in (1, 2, 3, 4)), {f'S3-T9b-{n}': c9.get(f'S3-T9b-{n}', {}).get('st') for n in (1, 2, 3, 4)})
    v = c9.get('S3-T7-2年', {}).get('v') or {}
    put('S3-T7 今年と前の年（2.4MB＝2,400,000 バイト以内）', (v.get('added', 10**12) <= 2400000) if v else 'UNVERIFIED', v)
else:
    put('S3-T9(b)', 'UNVERIFIED', '出力が無い')

# ---- S3-T3（ブラウザ）
c1, c2 = lastjson(os.path.join(B, 't3_O57zf4_d1_c1.log')), lastjson(os.path.join(B, 't3_O57zf4_d1_c2.log'))
tool_ok = bool(c1 and c2 and c1['hash'] == c2['hash'] and c1['hashX'] == c2['hashX'])
put('S3-T3 道具の確かめ（O57zf4 を2回。判定に使わない）', 'INFO', {'同じ': tool_ok, 'hash': [c1 and c1['hash'], c2 and c2['hash']], 'hashX': [c1 and c1['hashX'], c2 and c2['hashX']], 'errors': [c1 and c1['errors'], c2 and c2['errors']]})
for d, o, n in (('d1', c1, lastjson(os.path.join(B, 't3_O57zf5_d1.log'))), ('d0', lastjson(os.path.join(B, 't3_O57zf4_d0.log')), lastjson(os.path.join(B, 't3_O57zf5_d0.log')))):
    if not (o and n): put(f'S3-T3(a) {d}', 'UNVERIFIED', '出力が無い'); continue
    v = {'hash': [o['hash'], n['hash']], 'hashX': [o['hashX'], n['hashX']], 'simRandPerDay': [o['simRandPerDay'], n['simRandPerDay']], 'uiRandPerDay': [o['uiRandPerDay'], n['uiRandPerDay']], 'errors': [o['errors'], n['errors']], 'plog（後）': n.get('plog')}
    ok = o['hash'] == n['hash'] and o['simRandPerDay'] == n['simRandPerDay'] and not o['errors'] and not n['errors'] and all(a >= b for a, b in zip(o['uiRandPerDay'], n['uiRandPerDay']))
    okX = o['hashX'] == n['hashX']
    put(f'S3-T3(a) {d}', (ok and okX) if tool_ok else ('UNVERIFIED' if ok else False), v)
try: qd = open(os.path.join(B, 'qa_diff.log'), encoding='utf-8', errors='replace').read()
except Exception: qd = ''
put('S3-T3 canvas_qa', ('QA-DIFF PASS' in qd) if qd else 'UNVERIFIED', [l for l in qd.splitlines() if l.startswith('TOTAL') or 'QA-DIFF' in l])

# ---- S3-T8（ブラウザ）：4回の中央
P = {b: [J(os.path.join(B, f'perf_{b}_{k}.json')) for k in (1, 2, 3, 4)] for b in ('O57zf4', 'O57zf5')}
if all(all(x) for x in P.values()):
    Kk = ['bootReadyMs', 'loadStateMs', 'saveMs', 'dayMs', 'heapAfterDaysMB', 'frameMedianMs']
    md = {b: {k: stt.median([x['summary'][k] for x in P[b]]) for k in Kk} for b in P}
    o, n = md['O57zf4'], md['O57zf5']
    items = [('起動', n['bootReadyMs'] <= o['bootReadyMs'] * 1.05), ('セーブの読みこみ', n['loadStateMs'] <= o['loadStateMs'] * 1.05), ('セーブ', n['saveMs'] <= o['saveMs'] * 1.05), ('1日', n['dayMs'] <= o['dayMs'] * 1.05), ('ヒープ', n['heapAfterDaysMB'] <= o['heapAfterDaysMB'] + 5)]
    put('S3-T8 ブラウザ（4回の中央）', all(x for _, x in items), {'項目': dict(items), '中央': md, '4回の値': {b: {k: [x['summary'][k] for x in P[b]] for k in Kk} for b in P}, 'errors': {b: [e for x in P[b] for e in x['summary'].get('errors', [])] for b in P}})
else:
    put('S3-T8 ブラウザ', 'UNVERIFIED', {b: [bool(x) for x in v] for b, v in P.items()})

print('まとめ', json.dumps({s: [i for i, x in res if x == s] for s in ('PASS', 'FAIL', 'UNVERIFIED')}, ensure_ascii=False))
