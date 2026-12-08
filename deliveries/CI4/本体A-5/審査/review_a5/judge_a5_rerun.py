# CI4 本体A-5 の判定の台本（試験の結果を見る前に書いた）。計画 deliveries/CI4/本体A-5/CI4_BODY_A5_PLAN.md §2 の基準をそのまま判定にした。
# python3 -I judge_a5.py <scratchpad>
# 書いた時刻はファイルの保存の時刻を見ること。
import sys, os, json, re, subprocess, statistics as stt
from collections import Counter
S = sys.argv[1]; D = os.path.join(S, 'out/ci4a5'); A = os.path.join(D, 'a'); B = os.path.join(D, 'b')
res = []
def put(i, ok, v):
    st = ok if isinstance(ok, str) else ('PASS' if ok else 'FAIL'); res.append((i, st)); print(st, i, json.dumps(v, ensure_ascii=False)[:1800])
def J(p):
    try: return json.load(open(p, encoding='utf-8'))
    except Exception: return None
def txt(p):
    try: return open(p, encoding='utf-8', errors='replace').read()
    except Exception: return ''
def chk(d, cid):
    for c in (d or {}).get('checks', []):
        if c['id'] == cid: return c
    return None
def sts(d): return {c['id']: c['st'] for c in (d or {}).get('checks', [])}

# ---- A5-T1：組み立て
f = txt(os.path.join(D, 'a5t1_files.txt')).split(); ld = txt(os.path.join(D, 'a5t1_live.diff'))
lines = [l for l in ld.splitlines() if l[:1] in '<>']; hdr = re.findall(r'^(\d+)c(\d+)$', ld, re.M)
# 変えた行が liveRestoreInning の関数の中か：差の行の1つ前の行（headless158）が P.liveRestoreInning の始まり（台本の試しで直した。変えた行の文字には関数の名前が入らない）
try: L8 = open(os.path.join(S, 'headless158/headless-live.js'), encoding='utf-8').read().splitlines(); inRI = len(hdr) == 1 and 'P.liveRestoreInning = ' in L8[int(hdr[0][1]) - 2]
except Exception: inRI = False
put('A5-T1 ちがうファイルが headless-live.js と README.md だけ・headless-live.js の差は liveRestoreInning の中の1行', bool(f) and sorted(x for x in f if x != 'DIFF') == ['./README.md', './headless-live.js'] and len(lines) == 2 and inRI,
    {'files': f, 'liveDiffLines': len(lines), 'hunks': hdr, 'inLiveRestoreInning': inRI})

# ---- A5-T2：A3-T5（t5・t5c）。158 の A3-T5c の値が 152y（本体A-4 の列）と全部同じ・ほかの合否も同じ
a158, a157, a52y = J(os.path.join(A, 'a3_158.json')), J(os.path.join(A, 'a3_157.json')), J(os.path.join(S, 'out/ci4a4b/a/a3_152y.json'))
if a158 and a52y:
    c8, cy = chk(a158, 'A3-T5c'), chk(a52y, 'A3-T5c')
    keys = ('tool', 'liveGid', 'before', 'after', 'dup', 'done')
    same = c8 and cy and all(c8['v'].get(k) == cy['v'].get(k) for k in keys)
    put('A5-T2 A3-T5c が PASS で値が headless152y と同じ', bool(c8 and c8['st'] == 'PASS' and same), {'158': c8 and {'st': c8['st'], **{k: c8['v'].get(k) for k in keys}}, '152y': cy and {k: cy['v'].get(k) for k in keys}})
    X, Y = sts(a52y), sts(a158); d = [(k, X.get(k), Y.get(k)) for k in sorted(set(X) | set(Y)) if X.get(k) != Y.get(k)]
    put('A5-T2 A3-T5 のほかの項目の合否が headless152y と同じ', not d, {'152y': dict(Counter(X.values())), '158': dict(Counter(Y.values())), '合否がちがう': d})
    c7 = chk(a157, 'A3-T5c') if a157 else None
    put('A5-T2 参考（headless157。直す前。判定に使わない）', 'INFO', c7 and {'st': c7['st'], 'after': c7['v'].get('after')})
else: put('A5-T2', 'UNVERIFIED', {'出力が無い': [n for n, x in (('a3_158', a158), ('a3_152y', a52y)) if not x]})

# ---- A5-T3：書き出しに印が入らない
x8, x7 = J(os.path.join(A, 'a5_158.json')), J(os.path.join(A, 'a5_157.json'))
c = chk(x8, 'A5-T3'); put('A5-T3 (1)〜(3) のどの書き出しにも ci4m が無い（headless158）', c['st'] == 'PASS' if c else 'UNVERIFIED', c and c['v'])
c7 = chk(x7, 'A5-T3'); put('A5-T3 参考（headless157）', 'INFO', c7 and {'st': c7['st'], 'innerMarkAfter': c7['v'].get('innerMarkAfter'), 'innerMarkBefore': c7['v'].get('innerMarkBefore')})
ex = {(v, k): txt(os.path.join(A, f'exp_{v}_{k}.live.json')) for v in ('158', '157') for k in (1, 2)}
if all(ex.values()):
    nc = all('"ci4m"' not in t for t in ex.values())
    put('A5-T3 書き出し：158 の2回がバイト単位で同じ・ci4m が無い・157 の2回とも同じ', ex[('158', 1)] == ex[('158', 2)] == ex[('157', 1)] == ex[('157', 2)] and nc,
        {'bytes': {f'{v}_{k}': len(t) for (v, k), t in ex.items()}, 'same158': ex[('158', 1)] == ex[('158', 2)], 'same157': ex[('157', 1)] == ex[('157', 2)], 'same158_157': ex[('158', 1)] == ex[('157', 1)], 'noCi4m': nc})
else: put('A5-T3 書き出し', 'UNVERIFIED', {'出力が無い': [f'{v}_{k}' for (v, k), t in ex.items() if not t]})

# ---- A5-T4：A4-T3a・A4-T9b(a)(b) が PASS・A4-T3a の endHash が 157 と同じ
b8, b7 = J(os.path.join(A, 'a4_158.json')), J(os.path.join(A, 'a4_157.json'))
if b8 and b7:
    ids = ('A4-T3a', 'A4-T9b(a)', 'A4-T9b(b)'); s8 = sts(b8)
    h8, h7 = (b8.get('data', {}).get('t3new') or {}).get('endHash'), (b7.get('data', {}).get('t3new') or {}).get('endHash')
    put('A5-T4 A4-T3a・A4-T9b(a)・A4-T9b(b) が PASS（headless158）・A4-T3a の endHash が headless157 と同じ', all(s8.get(i) == 'PASS' for i in ids) and h8 is not None and h8 == h7, {'158': {i: s8.get(i) for i in ids}, '157': {i: sts(b7).get(i) for i in ids}, 'endHash': [h8, h7]})
else: put('A5-T4', 'UNVERIFIED', {'出力が無い': [n for n, x in (('a4_158', b8), ('a4_157', b7)) if not x]})

# ---- A5-T5：同じエンジンで liveResume（A4-T3b の測りなおし）
c8, c7 = chk(x8, 'A5-T5'), chk(x7, 'A5-T5')
if c8 and c7:
    k = lambda c_: {'pre': (c_['v'].get('afterResume') or {}).get('pre'), 'total': (c_['v'].get('afterResume') or {}).get('total'), 'endHash': c_['v'].get('endHash'), 'endTotal': c_['v'].get('endTotal')}
    put('A5-T5 liveExport → liveAbort → 同じエンジンで liveResume：158・157 とも PASS で、pre・total・終わりの hash が同じ', c8['st'] == 'PASS' and c7['st'] == 'PASS' and k(c8) == k(c7), {'158': {'st': c8['st'], **k(c8)}, '157': {'st': c7['st'], **k(c7)}})
else: put('A5-T5', 'UNVERIFIED', {'出力が無い': [n for n, x in (('158', c8), ('157', c7)) if not x]})

# ---- A5-T6：A4-T6b の測りなおし
c8, c7 = chk(x8, 'A5-T6'), chk(x7, 'A5-T6')
put('A5-T6 ウエスト・配球サイン・申告敬遠（headless158。試合采配の試合の記録だけで数える）', c8['st'] == 'PASS' if c8 and c8['st'] in ('PASS', 'FAIL') else 'UNVERIFIED', c8 and c8['v'])
put('A5-T6 参考（headless157 の値。manual＋cons の和が同じか）', 'INFO', c7 and {'st': c7['st'], 'consPlusManual': [c8 and c8['v'].get('consPlusManual'), c7['v'].get('consPlusManual')], 'cons': [c8 and c8['v'].get('cons'), c7['v'].get('cons')], 'manual': [c8 and c8['v'].get('manual'), c7['v'].get('manual')]})

# ---- A5-T7：same_hl・CI4 の試験の合否が 157 と同じ
sh = txt(os.path.join(A, 'same_hl.log')); put('A5-T7 same_hl 158 と 157', 'PASS' if 'SAME-ALL PASS' in sh else ('FAIL' if sh else 'UNVERIFIED'), [l for l in sh.splitlines() if l.startswith('{"lbl"') or 'SAME-ALL' in l][:4])
q7, q8 = os.path.join(S, 'out/s32/a/quick_157.json'), os.path.join(A, 'quick_158.json')
if os.path.exists(q7) and os.path.exists(q8):
    p = subprocess.run(['python3', '-I', S + '/work/ci4e/t22/qcmp22.py', q7, q8], capture_output=True, text=True); o = p.stdout + p.stderr
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'qcmp22_rerun.txt'), 'w', encoding='utf-8').write(o); n = re.findall(r'ちがう所 (\d+)', o)
    put('A5-T7 ci4_quick の比べ（qcmp22）のちがう所 0', (n[-1] == '0') if n else 'UNVERIFIED', {'ちがう所': n[-1:]})
else: put('A5-T7 ci4_quick', 'UNVERIFIED', {'出力が無い': [x for x in (q7, q8) if not os.path.exists(x)]})
for nm in ('fix2', 'memo', 'own2'):
    u, v = J(os.path.join(S, f'out/s32/a/{nm}_157.json')), J(os.path.join(A, f'{nm}_158.json'))
    if u and v:
        X, Y = sts(u), sts(v); d = [(k, X.get(k), Y.get(k)) for k in sorted(set(X) | set(Y)) if X.get(k) != Y.get(k)]
        put(f'A5-T7 {nm} の合否が 157 と同じ', not d, {'157': dict(Counter(X.values())), '158': dict(Counter(Y.values())), '合否がちがう': d})
    else: put(f'A5-T7 {nm}', 'UNVERIFIED', {'出力が無い': [n for n, x in ((f'{nm}_157', u), (f'{nm}_158', v)) if not x]})

# ---- A5-T8：liveRestoreInning のあとのセーブが 157 と同じ
r8, r7 = (x8 or {}).get('data', {}).get('ri'), (x7 or {}).get('data', {}).get('ri')
if r8 and r7 and r8.get('saveHash') and r7.get('saveHash'):
    put('A5-T8 liveRestoreInning（rng same）で終えたあとのセーブの hash・乱数が 157 と同じ', r8['saveHash'] == r7['saveHash'] and r8['rng'] == r7['rng'], {'158': r8, '157': r7})
else: put('A5-T8', 'UNVERIFIED', {'158': r8, '157': r7})

# ---- A5-T9：本体A-4 の A4-T10b の測りなおし（基準は本体A-4 の計画と同じ）
L = ['ze7', 'zf6', 'zf6sh', 'ze7b']; Kk = ['bootReadyMs', 'loadStateMs', 'saveMs', 'dayMs', 'frameMedianMs', 'heapAfterDaysMB']
PB = {b: [J(os.path.join(B, f'perf_{b}_{k}.json')) for k in range(1, 7)] for b in L}
oth = re.findall(r'others=\[(\d+)\]', txt(os.path.join(D, 'a5_b.out')))
if all(all(x) for x in PB.values()):
    md = {b: {k: stt.median([x['summary'][k] for x in PB[b]]) for k in Kk} for b in L}; Z, Lg, Sh = md['ze7'], md['zf6'], md['zf6sh']
    lim = {'bootReadyMs': ('×', 1.05), 'loadStateMs': ('×', 1.05), 'saveMs': ('×', 1.05), 'dayMs': ('×', 1.02), 'frameMedianMs': ('×', 1.10), 'heapAfterDaysMB': ('+', 5)}
    okf = lambda X, k, base: X[k] <= base[k] * lim[k][1] if lim[k][0] == '×' else X[k] <= base[k] + lim[k][1]
    items = {k: okf(Lg, k, Z) for k in Kk}; same = {k: okf(md['ze7b'], k, Z) for k in Kk}
    put('A5-T9 ブラウザ legacy の予算（6回の中央。A4-T10b と同じ）', all(items.values()), {'項目': items, '中央': md, '同じ版どうし（ze7b が ze7 の予算の内か。測りの幅）': same, '予算の外れた項目のうち同じ版どうしでも外れる': [k for k in Kk if not items[k] and not same[k]], '6回の値': {b: {k: [x['summary'][k] for x in PB[b]] for k in Kk} for b in L}, 'ほかの重い試験の数（others）': oth})
    put('A5-T9 ブラウザ shadow の1フレームの間隔 ≦ legacy×1.10', Sh['frameMedianMs'] <= Lg['frameMedianMs'] * 1.10, {'shadow': Sh['frameMedianMs'], 'legacy': Lg['frameMedianMs'], '比': round(Sh['frameMedianMs'] / Lg['frameMedianMs'], 3) if Lg['frameMedianMs'] else None})
else: put('A5-T9 ブラウザ', 'UNVERIFIED', {b: [bool(x) for x in v_] for b, v_ in PB.items()})
L5 = ['ze7', 'zf6', 'zf6sh', 'ze7b', 'zf5']
G = {b: [J(os.path.join(B, f'gc_{b}_{k}.json')) for k in range(1, 7)] for b in L5}
if all(all(G[b]) for b in L5[:4]):
    hm = {b: stt.median([x['summary']['heapAfterGCMB'] for x in G[b]]) for b in L5 if all(G[b])}
    put('A5-T9 ブラウザ GC のあとのヒープ（6回の中央） legacy ≦ O57ze7＋5MB', hm['zf6'] <= hm['ze7'] + 5, {'中央 MB': hm, '同じ版どうしの差（ze7b−ze7）': round(hm['ze7b'] - hm['ze7'], 2)})
else: put('A5-T9 ブラウザ GC のあとのヒープ', 'UNVERIFIED', {b: [bool(x) for x in v_] for b, v_ in G.items()})

print('まとめ', json.dumps({s: [i for i, x in res if x == s] for s in ('PASS', 'FAIL', 'UNVERIFIED')}, ensure_ascii=False))
