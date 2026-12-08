# CI4 本体B-1-3 の判定（B13-T2・T3・T6・T7・T8・T9）。計画 deliveries/CI4/本体B/CI4_BODY_B13_PLAN.md §5（判定のしかたは試験の結果を見る前に書いた）。
# b12_judge.py（本体B-1-2）の写しで、版の名前を変え、B-1-2 の審査の指摘を直した：own2 は fix2・memo と同じく列の比べ own2_cmp.txt の「合否がちがう N」を読む（D2）、
# B13-T7 の再開の確かめは b13_t7r.js（us を除いた全部の欄。観察 E は参考に書く）、B13-T6 に D5（ci4_shA_v.js の A-T8d）を参考に書く、B13-T9 のブラウザは静かな時間の列（b13_quiet.sh）の出力を読み、
# 静かな時間にならなかったら「未確認」。B13-T4・T5 は b13t5_judge.py。書いた時刻はファイルの保存の時刻を見ること。
# python3 -I b13_judge.py <out/ci4b13/t> <out/ci4b13/q> <b13_quiet2.out>（版2：ヘッドレスの B13-T9 も <q>/hl の静かな時間の正式の測りで判定する）   （a/ がヘッドレスの列 b13t_a.sh、b/ がブラウザの列 b13t_b.sh の出力。前の版 160・O57zg3、この版 164・O57zg5）
import json, sys, os, re, statistics as stt
from collections import Counter
D = sys.argv[1]; A = os.path.join(D, 'a'); B = os.path.join(D, 'b'); Q = sys.argv[2] if len(sys.argv) > 2 else None; QOUT = sys.argv[3] if len(sys.argv) > 3 else None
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

# ---- B13-T2：legacy の非干渉
s = txt(os.path.join(A, 'same_hl.log')); put('B13-T2 same_hl', 'SAME-ALL PASS' in s if s else 'UNVERIFIED', {'SAME-ALL': re.findall(r'SAME-ALL \w+', s)[-1:] if s else None})
q = txt(os.path.join(A, 'qcmp22.txt')); m = re.findall(r'ちがう所 (\d+)', q); put('B13-T2 ci4_quick（ちがう所 0）', (m[-1] == '0') if m else 'UNVERIFIED', {'ちがう所': m[-1:] if m else None})
for n in ('fix2', 'memo', 'own2'):
    t = txt(os.path.join(A, f'{n}_cmp.txt')); m = re.findall(r'合否がちがう (\d+)', t); put(f'B13-T2 {n}（合否がちがう 0）', (m[-1] == '0') if m else 'UNVERIFIED', {'行': t.strip().splitlines()[:2]})

# ---- B13-T3：shadow の非干渉（ci4_shB。どの項目も PASS で、前の版と合否が同じ）
ok, w = cmpst('shB_160.json', 'shB_164.json', need_all_pass=True); put('B13-T3 ci4_shB', ok, w)

# ---- B13-T6：情報の境界（ci4_shA の A-T7 がこの版で PASS。ほかの項目も前の版と合否が同じ）
c = sts(J(os.path.join(A, 'shA_164.json')))
put('B13-T6 A-T7（この版）', (c.get('A-T7') == 'PASS') if c else 'UNVERIFIED', {'A-T7': c.get('A-T7') if c else None})
ok, w = cmpst('shA_160.json', 'shA_164.json'); put('B13-T6 参考：ci4_shA のほかの項目が前の版と同じ合否', ok, w)
cv = J(os.path.join(A, 'shAv_164.json')); cvd = [x for x in ((cv or {}).get('checks') or []) if x.get('id') == 'A-T8d']
put('B13-T6 参考（判定に使わない）：D5 の A-T8d（版が CI4SH_API.VER.model）', 'INFO', {'A-T8d': cvd[0].get('st') if cvd else None, 'v': (cvd[0].get('v') if cvd else None)})

# ---- B13-T7：A3-T2〜T5
n1 = {v: J(os.path.join(A, f'n1_{v}.json')) for v in ('160', '164')}
if all(n1.values()):
    K = ['games', 'pitches', 'live', 'rebuilt', 'summaryGames', 'reproduced']; z = n1['164']
    okA = z.get('pitches') == z.get('live') and z.get('summaryGames') == 3 and z.get('rebuilt') == 0 and z.get('reproduced') is False
    put('B13-T7 A3-T2（ci4_a3n1）', okA and all(n1['160'].get(k) == z.get(k) for k in K), {v: {k: n1[v].get(k) for k in K} for v in n1})
else: put('B13-T7 A3-T2', 'UNVERIFIED', {v: bool(x) for v, x in n1.items()})
ok, w = cmpst('a3_160.json', 'a3_164.json', need_all_pass=True); put('B13-T7 A3-T3・A3-T5（ci4_a3 t3,t5,t5c）', ok, w)
ok, w = cmpst('shA2_160.json', 'shA2_164.json', need_all_pass=True); put('B13-T7 A3-T4（ci4_shA2 t8…）', ok, w)

# ---- B13-T7 の追加：イニングの保存から再開した試合の記録が、止めずに進めたときと us を除いた全部の欄で同じ（b13_t7r.js。両方の版で PASS）
t7 = {v: J(os.path.join(A, f't7r_{v}.json')) for v in ('160', '164')}
if all(t7.values()):
    put('B13-T7 再開した試合の記録（b13_t7r・us を除く）', all(x.get('st') == 'PASS' for x in t7.values()), {v: {'st': x.get('st'), 'excluded': x.get('excluded'), 'v': x.get('v'), 'err': x.get('err')} for v, x in t7.items()})
    for v, x in t7.items(): put(f'B13-T7 観察 E（判定に使わない。自分の試合のあとに読みこみなおす形）{v}', 'INFO', {k: (x.get('E') or {}).get(k) for k in ('st', 'reload', 'round', 'ownRoundA', 'gamesE', 'common', 'differ', 'maxRel', 'diffs')})
else: put('B13-T7 再開した試合の記録（b13_t7r）', 'UNVERIFIED', {v: bool(x) for v, x in t7.items()})

# ---- B13-T8：state_hash（描く・描かない：ハッシュ・試合の乱数・誤りが O57zg3 と同じ。画面の乱数は比べない）と canvas_qa（新しい A・B 0）
def g(f):
    L = [l for l in txt(f).splitlines() if l.startswith('{') and '"hash"' in l]
    if not L: return None
    j = json.loads(L[-1]); return {'hash': j['hash'], 'sim': j['simRandPerDay'], 'ui': j['uiRandPerDay'], 'err': len(j['errors'])}
for d in ('1', '0'):
    x, y = g(os.path.join(B, f'sh_O57zg3_d{d}.log')), g(os.path.join(B, f'sh_O57zg5_d{d}.log'))
    if x and y: put(f'B13-T8 state_hash d{d}', x['hash'] == y['hash'] and x['sim'] == y['sim'] and x['err'] == y['err'] == 0, {'O57zg3': x, 'O57zg5': y, '画面の乱数（比べない・参考）': 'same' if x['ui'] == y['ui'] else 'DIFF'})
    else: put(f'B13-T8 state_hash d{d}', 'UNVERIFIED', {'O57zg3': bool(x), 'O57zg5': bool(y)})
qd = txt(os.path.join(B, 'qa_diff.txt'))
na, nm = re.findall(r'新しい A・B（許可なし）: (\d+)', qd), re.findall(r'after に無い測定: (\d+)', qd)
put('B13-T8 canvas_qa（新しい A・B 0・after に無い測定 0）', (na[-1] == '0' and nm[-1] == '0') if (na and nm) else 'UNVERIFIED', {'新しい A・B': na[-1:], 'after に無い測定': nm[-1:], 'TOTAL': [l for l in qd.splitlines() if l.startswith('TOTAL')][-1:]})

# ---- B13-T8：表の照合と写真（ci4_b1ui.js 版3）。A：欄がある・記録 > 0・表のセルの食い違い 0・照合した行 > 0・「すべて出す」の行＝記録の球・「すべての試合」の行＝recentGames・
# 型の名前 ci4s-v3・状態のハッシュが同じ・画面の誤り 0。B（記録なし）・C（legacy）：状態のハッシュが同じ・画面の誤り 0。どの状態も縦 390・320 で横のはみ出し 0（docW ≦ 幅・main の横のはみ出し ≦ 0）・道具の誤りなし
U = J(os.path.join(B, 'b1ui_zg5.json'))
if U and all(k in (U.get('states') or {}) for k in ('A', 'B', 'C')):
    S_ = U['states']; a_ = S_['A']; c_ = a_.get('check') or {}; n_ = c_.get('n') or {}
    okA = bool(c_.get('found')) and (c_.get('records') or 0) > 0 and c_.get('misN') == 0 and all((n_.get(k) or 0) > 0 for k in ('summary', 'games', 'pitches')) \
        and (a_.get('more') or {}).get('rows') == (a_.get('more') or {}).get('want') and (a_.get('allGames') or {}).get('rows') == (a_.get('allGames') or {}).get('want') and c_.get('model') == 'ci4s-v3'
    fit = {k: {nm: (f.get('docW', 1e9) <= f.get('w', 0) and f.get('mainOverX', 1) <= 0) for nm, f in (S_[k].get('shotFit') or {}).items()} for k in ('A', 'B', 'C')}
    okFit = all(len(v) == 2 and all(v.values()) for v in fit.values())
    okAll = all(S_[k].get('hashSame') is True and S_[k].get('nErr') == 0 and not S_[k].get('toolError') for k in ('A', 'B', 'C'))
    put('B13-T8 表の照合・写真・型の名前（ci4_b1ui 版3）', okA and okFit and okAll, {'A': {'found': c_.get('found'), 'records': c_.get('records'), 'misN': c_.get('misN'), 'n': n_, 'more': a_.get('more'), 'allGames': a_.get('allGames'), 'model': c_.get('model'), 'mode': c_.get('mode')},
        'hashSame': {k: S_[k].get('hashSame') for k in S_}, 'nErr': {k: S_[k].get('nErr') for k in S_}, 'toolError': {k: bool(S_[k].get('toolError')) for k in S_}, '横のはみ出しなし': fit,
        'B の記録': (S_['B'].get('check') or {}).get('records'), 'C の mode': (S_['C'].get('check') or {}).get('mode')})
else: put('B13-T8 表の照合・写真・型の名前', 'UNVERIFIED', {'出力': bool(U)})

# ---- B13-T9（ヘッドレス）：CPU 時間の5回の中央。この版の shadow ≦ この版の legacy × 1.5、この版の shadow ≦ 前の版の shadow × 1.05（基準は変えていない）
# 版2（2026-12-08、ユーザーの指示「性能試験は重い試験が存在しない状態で正式測定」）：正式の値は静かな時間の列 b13_quiet2.sh の出力（<q>/hl）。
#   どの測りも、始め・終わりの others が 0 で、待ちの行が quiet=1 のときだけ判定する（そうでなければ未確認）。
#   ヘッドレスの列 b13t_a.sh が高負荷のなかで測った値（<t>/a）は参考（INFO）に並べる（判定に使わない）。
qt2 = txt(QOUT) if QOUT else ''
def t9hl(dirp):
    P = {(v, m): [J(os.path.join(dirp, f'perf_{v}_{m}_{k}.json')) for k in (1, 2, 3, 4, 5)] for v in ('160', '164') for m in ('legacy', 'shadow')}
    if not all(all(x) for x in P.values()): return P, None
    md = {f'{v}_{m}': stt.median([x['cpuMs'] for x in P[(v, m)]]) for v, m in P}; mw = {f'{v}_{m}': stt.median([x['ms'] for x in P[(v, m)]]) for v, m in P}
    return P, (md, mw, md['164_shadow'] / md['164_legacy'], md['164_shadow'] / md['160_shadow'])
_, ref = t9hl(A)
put('B13-T9 ヘッドレス 参考（高負荷のなかの測り。判定に使わない）', 'INFO', ref and {'比 shadow/legacy': round(ref[2], 4), '比 shadow/前の版': round(ref[3], 4), 'CPU ms の中央': {k: round(v) for k, v in ref[0].items()}})
HQ = os.path.join(Q, 'hl') if Q else None
wq2 = re.search(r'B13_Q_WAIT quiet=(\d) waited=(\d+)s others=(\d+)', qt2)
hq_ok = bool(wq2) and wq2.group(1) == '1' and wq2.group(3) == '0'; hq_probs = []
for k in (1, 2, 3, 4, 5):
    for m in ('legacy', 'shadow'):
        for v in ('160', '164'):
            n = f'hl_perf_{v}_{m}_{k}'; st_ = re.search(r'==> ' + n + r' \S+ others=\[(\d+)\]', qt2); en = re.search(r'EXIT ' + n + r' (\d+) end=\S+ others_end=\[(\d+)\]', qt2)
            if not (st_ and en and st_.group(1) == '0' and en.group(2) == '0'): hq_ok = False; hq_probs.append(n)
P, hres = t9hl(HQ) if HQ else ({}, None)
if hres and hq_ok:
    md, mw, r1, r2 = hres
    put('B13-T9 ヘッドレス shadow ≦ legacy×1.5（この版。静かな時間の正式の測り）', r1 <= 1.5, {'比': round(r1, 4), 'CPU ms の中央': {k: round(v) for k, v in md.items()}})
    put('B13-T9 ヘッドレス shadow ≦ 前の版の shadow×1.05（静かな時間の正式の測り）', r2 <= 1.05, {'比': round(r2, 4), '参考 legacy の比（この版／前の版）': round(md['164_legacy'] / md['160_legacy'], 4), '参考 実時間の中央 ms': {k: round(v) for k, v in mw.items()}, 'n': [x.get('n') for x in P[('164', 'shadow')]]})
else: put('B13-T9 ヘッドレス（静かな時間の正式の測り）', 'UNVERIFIED', {'静かな時間': hq_ok, '静かでない・印が無い測り': hq_probs[:10], '値': bool(hres)})

# ---- B13-T9（ブラウザ）：本体A-4 の A4-T10b と同じ基準を静かな時間の列（b13_quiet.sh）で。6回の中央。legacy の予算（O57zg3 に対して）・shadow の1フレーム ≦ legacy×1.10・GC のあとのヒープ legacy ≦ O57zg3＋5MB。
# 静かな時間：待ちの行が quiet=1・others=0 で、どの測りも始め・終わりの others が 0。そうでなければ判定は「未確認」（値は書く）。
qt = txt(QOUT) if QOUT else ''
wq = re.search(r'B13_Q_WAIT quiet=(\d) waited=(\d+)s others=(\d+)', qt)
L = ['zg3', 'zg5', 'zg5sh', 'zg3b']; Kk = ['bootReadyMs', 'loadStateMs', 'saveMs', 'dayMs', 'frameMedianMs', 'heapAfterDaysMB']
allq = bool(wq) and wq.group(1) == '1' and wq.group(3) == '0'; probs = []
for pre_ in ('perf', 'gc'):
    for k in range(1, 7):
        for b in L:
            n = f'{pre_}_{b}_{k}'; st_ = re.search(r'==> ' + n + r' \S+ others=\[(\d+)\]', qt); en = re.search(r'EXIT ' + n + r' (\d+) end=\S+ others_end=\[(\d+)\]', qt)
            if not (st_ and en and st_.group(1) == '0' and en.group(2) == '0'): allq = False
            if not en or en.group(1) != '0': probs.append(n)
sb, sa = re.search(r'SHA_BEFORE (.+)', qt), re.search(r'SHA_AFTER (.+)', qt)
put('B13-T9 ブラウザ 静かな時間', 'INFO', {'待ち': wq.group(0) if wq else None, 'どの測りも others 0': allq, '終わりが 0 でない・印が無い': probs[:10], '入力の sha が同じ': bool(sb and sa and sb.group(1).strip() == sa.group(1).strip())})
QD = Q or B
PB = {b: [J(os.path.join(QD, f'perf_{b}_{k}.json')) for k in range(1, 7)] for b in L}
if all(all(x) for x in PB.values()):
    md = {b: {k: stt.median([x['summary'][k] for x in PB[b]]) for k in Kk} for b in L}; Z, Lg, Sh = md['zg3'], md['zg5'], md['zg5sh']
    lim = {'bootReadyMs': ('×', 1.05), 'loadStateMs': ('×', 1.05), 'saveMs': ('×', 1.05), 'dayMs': ('×', 1.02), 'frameMedianMs': ('×', 1.10), 'heapAfterDaysMB': ('+', 5)}
    okf = lambda X, k, base: X[k] <= base[k] * lim[k][1] if lim[k][0] == '×' else X[k] <= base[k] + lim[k][1]
    items = {k: okf(Lg, k, Z) for k in Kk}; same = {k: okf(md['zg3b'], k, Z) for k in Kk}
    v1 = all(items.values()) if allq else 'UNVERIFIED'
    put('B13-T9 ブラウザ legacy の予算（6回の中央）', v1, {'項目': items, '中央': md, '同じ版どうし（zg3b が zg3 の予算の内か。測りの幅）': same, '外れた項目のうち同じ版どうしでも外れる': [k for k in Kk if not items[k] and not same[k]], '静かな時間': allq})
    v2 = (Sh['frameMedianMs'] <= Lg['frameMedianMs'] * 1.10) if allq else 'UNVERIFIED'
    put('B13-T9 ブラウザ shadow の1フレームの間隔 ≦ legacy×1.10', v2, {'shadow': Sh['frameMedianMs'], 'legacy': Lg['frameMedianMs'], '静かな時間': allq})
else: put('B13-T9 ブラウザ', 'UNVERIFIED', {b: [bool(x) for x in v_] for b, v_ in PB.items()})
G = {b: [J(os.path.join(QD, f'gc_{b}_{k}.json')) for k in range(1, 7)] for b in L}
if all(all(x) for x in G.values()):
    hm = {b: stt.median([x['summary']['heapAfterGCMB'] for x in G[b]]) for b in L}
    v3 = (hm['zg5'] <= hm['zg3'] + 5) if allq else 'UNVERIFIED'
    put('B13-T9 ブラウザ GC のあとのヒープ（6回の中央） legacy ≦ O57zg3＋5MB', v3, {'中央 MB': hm, '同じ版どうしの差（zg3b−zg3）': round(hm['zg3b'] - hm['zg3'], 2), 'shadow−legacy': round(hm['zg5sh'] - hm['zg5'], 2), '静かな時間': allq})
else: put('B13-T9 ブラウザ GC のあとのヒープ', 'UNVERIFIED', {b: [bool(x) for x in v_] for b, v_ in G.items()})

print('まとめ', json.dumps({s: [i for i, x in res if x == s] for s in ('PASS', 'FAIL', 'UNVERIFIED', 'INFO')}, ensure_ascii=False))
