# CI4 本体B-1 の判定（B1-T2・T3・T6・T7・T8 の state_hash と canvas_qa・T9）。計画 deliveries/CI4/本体B/CI4_BODY_B_PLAN.md §2・§8.5
# （判定のしかたは試験の結果を見る前に書いた）。B1-T4・T5 は b1t5_judge.py、B1-T8 の表の照合は ci4_b1ui.js。書いた時刻はファイルの保存の時刻を見ること。
# python3 -I b1_judge.py <out/ci4b1/t>   （a/ がヘッドレスの列 b1t_a.sh、b/ がブラウザの列 b1t_b.sh の出力。前の版 155・O57zf9、この版 156・O57zg1）
import json, sys, os, re, statistics as stt
from collections import Counter
D = sys.argv[1]; A = os.path.join(D, 'a'); B = os.path.join(D, 'b')
res = []
def put(i, ok, why):
    s = 'PASS' if ok is True else 'FAIL' if ok is False else ok
    res.append((i, s)); print(i, s, json.dumps(why, ensure_ascii=False)[:1800])
def J(p):
    try: return json.load(open(p, encoding='utf-8'))
    except Exception: return None
def txt(p):
    try: return open(p, encoding='utf-8', errors='replace').read()
    except Exception: return ''
def sts(j): return {c['id']: c['st'] for c in (j or {}).get('checks', [])}
def cmpst(fa, fb, need_all_pass=False):
    a, b = J(os.path.join(A, fa)), J(os.path.join(A, fb))
    if not (a and b): return 'UNVERIFIED', {'出力が無い': [fa if not a else None, fb if not b else None]}
    X, Y = sts(a), sts(b); d = [(k, X.get(k), Y.get(k)) for k in sorted(set(X) | set(Y)) if X.get(k) != Y.get(k)]
    bad = [k for k, v in Y.items() if v == 'FAIL']
    ok = not d and (not need_all_pass or not bad)
    return ok, {'前の版': dict(Counter(X.values())), 'この版': dict(Counter(Y.values())), '合否がちがう': d, 'この版の FAIL': bad}

# ---- B1-T2：legacy の非干渉
s = txt(os.path.join(A, 'same_hl.log')); put('B1-T2 same_hl', 'SAME-ALL PASS' in s if s else 'UNVERIFIED', {'SAME-ALL': re.findall(r'SAME-ALL \w+', s)[-1:] if s else None})
q = txt(os.path.join(A, 'qcmp22.txt')); m = re.findall(r'ちがう所 (\d+)', q); put('B1-T2 ci4_quick（ちがう所 0）', (m[-1] == '0') if m else 'UNVERIFIED', {'ちがう所': m[-1:] if m else None})
for n in ('fix2', 'memo'):
    t = txt(os.path.join(A, f'{n}_cmp.txt')); m = re.findall(r'合否がちがう (\d+)', t); put(f'B1-T2 {n}（合否がちがう 0）', (m[-1] == '0') if m else 'UNVERIFIED', {'行': t.strip().splitlines()[:2]})
ok, w = cmpst('own2_155.json', 'own2_156.json'); put('B1-T2 own2（両方の版で合否が同じ）', ok, w)

# ---- B1-T3：shadow の非干渉（ci4_shB。どの項目も PASS で、前の版と合否が同じ）
ok, w = cmpst('shB_155.json', 'shB_156.json', need_all_pass=True); put('B1-T3 ci4_shB', ok, w)

# ---- B1-T6：情報の境界（ci4_shA の A-T7 がこの版で PASS。ほかの項目も前の版と合否が同じ）
c = sts(J(os.path.join(A, 'shA_156.json')))
put('B1-T6 A-T7（この版）', (c.get('A-T7') == 'PASS') if c else 'UNVERIFIED', {'A-T7': c.get('A-T7') if c else None})
ok, w = cmpst('shA_155.json', 'shA_156.json'); put('B1-T6 参考：ci4_shA のほかの項目が前の版と同じ合否', ok, w)

# ---- B1-T7：A3-T2〜T5
n1 = {v: J(os.path.join(A, f'n1_{v}.json')) for v in ('155', '156')}
if all(n1.values()):
    K = ['games', 'pitches', 'live', 'rebuilt', 'summaryGames', 'reproduced']; z = n1['156']
    okA = z.get('pitches') == z.get('live') and z.get('summaryGames') == 3 and z.get('rebuilt') == 0 and z.get('reproduced') is False
    put('B1-T7 A3-T2（ci4_a3n1）', okA and all(n1['155'].get(k) == z.get(k) for k in K), {v: {k: n1[v].get(k) for k in K} for v in n1})
else: put('B1-T7 A3-T2', 'UNVERIFIED', {v: bool(x) for v, x in n1.items()})
ok, w = cmpst('a3_155.json', 'a3_156.json', need_all_pass=True); put('B1-T7 A3-T3・A3-T5（ci4_a3 t3,t5,t5c）', ok, w)
ok, w = cmpst('shA2_155.json', 'shA2_156.json', need_all_pass=True); put('B1-T7 A3-T4（ci4_shA2 t8…）', ok, w)

# ---- B1-T8：state_hash（描く・描かない：ハッシュ・試合の乱数・誤りが O57zf9 と同じ。画面の乱数は比べない）と canvas_qa（新しい A・B 0）
def g(f):
    L = [l for l in txt(f).splitlines() if l.startswith('{') and '"hash"' in l]
    if not L: return None
    j = json.loads(L[-1]); return {'hash': j['hash'], 'sim': j['simRandPerDay'], 'ui': j['uiRandPerDay'], 'err': len(j['errors'])}
for d in ('1', '0'):
    x, y = g(os.path.join(B, f'sh_O57zf9_d{d}.log')), g(os.path.join(B, f'sh_O57zg1_d{d}.log'))
    if x and y: put(f'B1-T8 state_hash d{d}', x['hash'] == y['hash'] and x['sim'] == y['sim'] and x['err'] == y['err'] == 0, {'O57zf9': x, 'O57zg1': y, '画面の乱数（比べない・参考）': 'same' if x['ui'] == y['ui'] else 'DIFF'})
    else: put(f'B1-T8 state_hash d{d}', 'UNVERIFIED', {'O57zf9': bool(x), 'O57zg1': bool(y)})
# 列の中の qa_diff はフォルダを渡して動かなかった（EISDIR）。report.json を渡して回しなおした qa_diff2.txt があれば、そちらを読む（基準は変えない）
qdf = os.path.join(B, 'qa_diff2.txt') if os.path.exists(os.path.join(B, 'qa_diff2.txt')) else os.path.join(B, 'qa_diff.txt'); qd = txt(qdf)
na, nm = re.findall(r'新しい A・B（許可なし）: (\d+)', qd), re.findall(r'after に無い測定: (\d+)', qd)
put('B1-T8 canvas_qa（新しい A・B 0・after に無い測定 0）', (na[-1] == '0' and nm[-1] == '0') if (na and nm) else 'UNVERIFIED', {'新しい A・B': na[-1:], 'after に無い測定': nm[-1:], 'TOTAL': [l for l in qd.splitlines() if l.startswith('TOTAL')][-1:], 'file': os.path.basename(qdf)})

# ---- B1-T9（ヘッドレス）：CPU 時間の5回の中央。この版の shadow ≦ この版の legacy × 1.5、この版の shadow ≦ 前の版の shadow × 1.05
P = {(v, m): [J(os.path.join(A, f'perf_{v}_{m}_{k}.json')) for k in (1, 2, 3, 4, 5)] for v in ('155', '156') for m in ('legacy', 'shadow')}
if all(all(x) for x in P.values()):
    md = {f'{v}_{m}': stt.median([x['cpuMs'] for x in P[(v, m)]]) for v, m in P}; mw = {f'{v}_{m}': stt.median([x['ms'] for x in P[(v, m)]]) for v, m in P}
    r1, r2 = md['156_shadow'] / md['156_legacy'], md['156_shadow'] / md['155_shadow']
    put('B1-T9 ヘッドレス shadow ≦ legacy×1.5（この版）', r1 <= 1.5, {'比': round(r1, 4), 'CPU ms の中央': {k: round(v) for k, v in md.items()}})
    put('B1-T9 ヘッドレス shadow ≦ 前の版の shadow×1.05', r2 <= 1.05, {'比': round(r2, 4), '参考 legacy の比（この版／前の版）': round(md['156_legacy'] / md['155_legacy'], 4), '参考 実時間の中央 ms': {k: round(v) for k, v in mw.items()}, 'n': [x.get('n') for x in P[('156', 'shadow')]]})
else: put('B1-T9 ヘッドレス', 'UNVERIFIED', {f'{k[0]}_{k[1]}': [bool(x) for x in xs] for k, xs in P.items()})

# ---- B1-T9（ブラウザ）：本体A-4 の A4-T10b と同じ。6回の中央。legacy の予算（O57zf9 に対して）・shadow の1フレーム ≦ legacy×1.10・GC のあとのヒープ legacy ≦ O57zf9＋5MB
L = ['zf9', 'zg1', 'zg1sh', 'zf9b']; Kk = ['bootReadyMs', 'loadStateMs', 'saveMs', 'dayMs', 'frameMedianMs', 'heapAfterDaysMB']
PB = {b: [J(os.path.join(B, f'perf_{b}_{k}.json')) for k in range(1, 7)] for b in L}
if all(all(x) for x in PB.values()):
    md = {b: {k: stt.median([x['summary'][k] for x in PB[b]]) for k in Kk} for b in L}; Z, Lg, Sh = md['zf9'], md['zg1'], md['zg1sh']
    lim = {'bootReadyMs': ('×', 1.05), 'loadStateMs': ('×', 1.05), 'saveMs': ('×', 1.05), 'dayMs': ('×', 1.02), 'frameMedianMs': ('×', 1.10), 'heapAfterDaysMB': ('+', 5)}
    okf = lambda X, k, base: X[k] <= base[k] * lim[k][1] if lim[k][0] == '×' else X[k] <= base[k] + lim[k][1]
    items = {k: okf(Lg, k, Z) for k in Kk}; same = {k: okf(md['zf9b'], k, Z) for k in Kk}
    put('B1-T9 ブラウザ legacy の予算（6回の中央）', all(items.values()), {'項目': items, '中央': md, '同じ版どうし（zf9b が zf9 の予算の内か。測りの幅）': same, '外れた項目のうち同じ版どうしでも外れる': [k for k in Kk if not items[k] and not same[k]]})
    put('B1-T9 ブラウザ shadow の1フレームの間隔 ≦ legacy×1.10', Sh['frameMedianMs'] <= Lg['frameMedianMs'] * 1.10, {'shadow': Sh['frameMedianMs'], 'legacy': Lg['frameMedianMs']})
else: put('B1-T9 ブラウザ', 'UNVERIFIED', {b: [bool(x) for x in v_] for b, v_ in PB.items()})
G = {b: [J(os.path.join(B, f'gc_{b}_{k}.json')) for k in range(1, 7)] for b in L}
if all(all(x) for x in G.values()):
    hm = {b: stt.median([x['summary']['heapAfterGCMB'] for x in G[b]]) for b in L}
    put('B1-T9 ブラウザ GC のあとのヒープ（6回の中央） legacy ≦ O57zf9＋5MB', hm['zg1'] <= hm['zf9'] + 5, {'中央 MB': hm, '同じ版どうしの差（zf9b−zf9）': round(hm['zf9b'] - hm['zf9'], 2), 'shadow−legacy': round(hm['zg1sh'] - hm['zg1'], 2)})
else: put('B1-T9 ブラウザ GC のあとのヒープ', 'UNVERIFIED', {b: [bool(x) for x in v_] for b, v_ in G.items()})

print('まとめ', json.dumps({s: [i for i, x in res if x == s] for s in ('PASS', 'FAIL', 'UNVERIFIED', 'INFO')}, ensure_ascii=False))
