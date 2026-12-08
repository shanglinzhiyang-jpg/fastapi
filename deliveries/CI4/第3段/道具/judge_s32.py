# CI4 第3段.2 の判定（S32-T1〜S32-T9）。計画 deliveries/CI4/第3段/CI4_S3_2_PLAN.md §2 の基準を、そのまま機械で当てる。試験の結果を見る前に書いた。
# 書いた時刻はファイルの保存の時刻を見ること。
# python3 -I judge_s32.py <scratchpad>   → 1項目1行（PASS／FAIL／UNVERIFIED／INFO と根拠の JSON）、最後に「まとめ」
import json, os, re, sys, statistics as stt, subprocess, difflib
S = sys.argv[1]
D3 = '/home/user/fastapi/deliveries/CI4/第3段'; R3 = D3 + '/結果'
A, B = S + '/out/s32/a', S + '/out/s32/b'; B1A = S + '/out/ci4b1/t/a'; BLD = S + '/out/s32/build'
res = []
def put(i, ok, v=None):
    st = ok if isinstance(ok, str) else ('PASS' if ok else 'FAIL'); res.append((i, st)); print(st, i, json.dumps(v, ensure_ascii=False, default=str)[:1500])
def J(f):
    try: return json.load(open(f, encoding='utf-8'))
    except Exception: return None
def txt(f):
    try: return open(f, encoding='utf-8', errors='replace').read()
    except Exception: return ''
def lastjson(f):
    L = [l for l in txt(f).splitlines() if l.startswith('{')]
    try: return json.loads(L[-1]) if L else None
    except Exception: return None
def stmap(d):
    L = (d or {}).get('checks') or (d or {}).get('results') or []
    return {(c.get('id') or c.get('name')): (c.get('st') or c.get('status')) for c in L}

# ---- S32-T1：組み立て
bo = txt(R3 + '/s32_build/build.out')
m1 = S + '/work/ci4b1/mods_O57zg1/tm_O53_99_zplog.js'
m2 = S + '/work/s32/mods_O57zg2/tm_O53_99_zplog.js'
mod = set()
try:
    for l in difflib.unified_diff(open(m1, encoding='utf-8').read().splitlines(), open(m2, encoding='utf-8').read().splitlines(), lineterm='', n=0):
        if l[:1] in '+-' and not l.startswith(('+++', '---')): mod.add(l[1:].strip())
except Exception as e: mod = None
def diff_lines(f):
    out = []
    for l in txt(f).splitlines():
        if l[:2] in ('< ', '> '): out.append(l[2:].strip())
    return out
hl = diff_lines(R3 + '/s32_build/diff_O57zg1_O57zg2.diff'); el = diff_lines(R3 + '/s32_build/engine_diff_156_O57zg2.diff')
hout = [l for l in hl if mod is None or l not in mod]
eout = [l for l in el if (mod is None or l not in mod) and not l.startswith('/* DOT-NPB エンジン（ヘッドレス用・自動生成）。もとのゲーム: dot-npb.O57zg') and not l.startswith('return { NPB_factory, meta: {"source":"dot-npb.O57zg')]
ok1 = mod is not None and len(hl) > 0 and not hout and not eout and 'DIFF_FILE' not in bo and 'refused/WARNING 0' in bo and '乱数の関数の数がちがう所 0' in bo and 'BUILD_S32_DONE' in bo
put('S32-T1 組み立て（差が zplog の行だけ・ほかのファイル同じ・乱数の関数の数・ガード）', ok1, {'html の差の行': len(hl), 'zplog に無い html の行': hout[:3], 'エンジンの差の行': len(el), 'zplog に無いエンジンの行（頭と meta を除く）': eout[:3], 'DIFF_FILE': 'DIFF_FILE' in bo, 'refused/WARNING 0': 'refused/WARNING 0' in bo, '乱数': '乱数の関数の数がちがう所 0' in bo})

# ---- S32-T2：単体の試験
u2, u1 = txt(R3 + '/s32_unit/unit_s32_O57zg2.txt'), txt(R3 + '/s32_unit/unit_s32_O57zg1.txt')
f1 = re.findall(r'^FAIL (U\d+)', u1, re.M)
put('S32-T2 単体の試験 O57zg2 で 14 項目すべて PASS', 'UNIT_PASS 14' in u2 and not re.search(r'^FAIL ', u2, re.M), {'O57zg2': re.findall(r'^UNIT_\w+ \d+', u2, re.M), '参考 O57zg1 の FAIL（U10・U14 の見こみ）': f1})

# ---- S32-T3：legacy・shadow で変わらない
sh = txt(A + '/same_hl.log')
put('S32-T3 same_hl headless157 headless156', 'SAME-ALL PASS' in sh if sh else 'UNVERIFIED', {'行': [l for l in sh.splitlines() if 'SAME-ALL' in l][-1:]})
q6, q7 = B1A + '/quick_156.json', A + '/quick_157.json'
if os.path.exists(q6) and os.path.exists(q7):
    p = subprocess.run(['python3', '-I', S + '/work/ci4e/t22/qcmp22.py', q6, q7], capture_output=True, text=True); o = p.stdout + p.stderr
    open(A + '/qcmp22.txt', 'w', encoding='utf-8').write(o); n = re.findall(r'ちがう所 (\d+)', o)
    put('S32-T3 ci4_quick の比べ（qcmp22）のちがう所 0', (n[-1] == '0') if n else 'UNVERIFIED', {'ちがう所': n[-1:]})
else: put('S32-T3 ci4_quick の比べ（qcmp22）', 'UNVERIFIED', {'156': os.path.exists(q6), '157': os.path.exists(q7)})
for t in ('fix2', 'memo', 'own2', 'shB'):
    a, b = J(f'{B1A}/{t}_156.json'), J(f'{A}/{t}_157.json')
    if a and b and stmap(a) and stmap(b):
        ma, mb = stmap(a), stmap(b); d = [(k, ma.get(k), mb.get(k)) for k in sorted(set(ma) | set(mb)) if ma.get(k) != mb.get(k)]
        put(f'S32-T3 ci4_{t} の合否が headless156 と同じ', not d, {'ちがう': d[:8], '156': dict((s, list(ma.values()).count(s)) for s in set(ma.values())), '157': dict((s, list(mb.values()).count(s)) for s in set(mb.values()))})
    else: put(f'S32-T3 ci4_{t} の合否が headless156 と同じ', 'UNVERIFIED', {'156': bool(a), '157': bool(b)})

# ---- S32-T4：試合采配の足した値を独立した記録と比べる（157 で (a)〜(d) PASS、156 でも同じ結果と並び）
t7, t6 = J(A + '/t4m_157.json'), J(A + '/t4m_156.json')
if t7:
    m7 = stmap(t7)
    for k in ('S32-T4a', 'S32-T4b', 'S32-T4c', 'S32-T4d'):
        c = [x for x in t7.get('checks', []) if x.get('id') == k]
        put(f'{k}（headless157）', m7.get(k) == 'PASS' if k in m7 else 'UNVERIFIED', c[0].get('v') if c else None)
    if t6:
        m6 = stmap(t6); same = m6 == m7 and t6.get('liveRowsHash') == t7.get('liveRowsHash') and t6.get('given') == t7.get('given')
        put('S32-T4 headless156 でも (a)〜(d) の結果と plogRow の並びが同じ', same, {'156': m6, '157': m7, 'liveRowsHash': [t6.get('liveRowsHash'), t7.get('liveRowsHash')], 'given が同じ': t6.get('given') == t7.get('given')})
    else: put('S32-T4 headless156 でも同じ', 'UNVERIFIED', {'156': False})
else: put('S32-T4', 'UNVERIFIED', {'157': False})

# ---- S32-T5：足した値のあるセーブで3つの画面
U = {b: J(f'{B}/ui_{b}_1y.json') for b in ('O57zg2', 'O57zg1', 'O57zf4')}
if all(U.values()):
    okv = {}
    for b, u in U.items():
        st = u.get('steps', {}); okv[b] = {'誤り': u.get('errN'), '配球分析': (st.get('haikyu') or {}).get('ok'), 'CI4 の欄': (st.get('ci4plog') or {}).get('ok'), '捕手': (st.get('catcher') or {}).get('ok'),
                                         'hx のある球': sum((c.get('hx') or 0) for c in (u.get('cols') or [])), '時間 ms（観察）': {k: (st.get(k) or {}).get('ms') for k in ('haikyu', 'ci4plog', 'catcher')}}
    a1 = all(v['誤り'] == 0 and v['配球分析'] and v['CI4 の欄'] and v['捕手'] for v in okv.values())
    a2 = okv['O57zg1']['hx のある球'] >= 1 and okv['O57zg2']['hx のある球'] >= 1
    g1, g2 = U['O57zg1']['steps'], U['O57zg2']['steps']
    a3 = (g1.get('haikyu') or {}).get('boxTextHash') == (g2.get('haikyu') or {}).get('boxTextHash') and (g1.get('ci4plog') or {}).get('bodyTextHash') == (g2.get('ci4plog') or {}).get('bodyTextHash')
    put('S32-T5 3つの画面（どの版も誤り 0・3つとも開けた・zg1／zg2 の列に hx 1 の球・zg1 と zg2 で文字が同じ）', a1 and a2 and a3, {'版ごと': okv, '誤りと開けた印': a1, 'hx': a2, '文字が同じ': a3, 'セーブ': U['O57zg2'].get('save'), 'セーブの大きさ': U['O57zg2'].get('saveBytes')})
else: put('S32-T5', 'UNVERIFIED', {b: bool(u) for b, u in U.items()})

# ---- S32-T6：性能
L = ['zg1', 'zg2', 'zg1b']; Kk = ['bootReadyMs', 'loadStateMs', 'saveMs', 'dayMs', 'frameMedianMs', 'heapAfterDaysMB']
PB = {b: [J(f'{B}/perf_{b}_{k}.json') for k in range(1, 7)] for b in L}
if all(all(x) for x in PB.values()):
    md = {b: {k: stt.median([x['summary'][k] for x in PB[b]]) for k in Kk} for b in L}; Z = md['zg1']
    lim = {'bootReadyMs': ('×', 1.05), 'loadStateMs': ('×', 1.05), 'saveMs': ('×', 1.05), 'dayMs': ('×', 1.02), 'frameMedianMs': ('×', 1.10), 'heapAfterDaysMB': ('+', 5)}
    okf = lambda X, k: X[k] <= Z[k] * lim[k][1] if lim[k][0] == '×' else X[k] <= Z[k] + lim[k][1]
    for k in Kk:
        a, s_ = okf(md['zg2'], k), okf(md['zg1b'], k)
        put(f'S32-T6 ブラウザ {k}（6回の中央、O57zg1 の予算 {lim[k][0]}{lim[k][1]}）', 'PASS' if a else ('FAIL' if s_ else 'UNVERIFIED'), {'zg1': Z[k], 'zg2': md['zg2'][k], 'zg1b（同じ版どうし）': md['zg1b'][k], 'zg2 が予算の内': a, 'zg1b が予算の内': s_})
    ov = {b: [(x.get('others') if isinstance(x, dict) else None) for x in PB[b]] for b in L}
else: put('S32-T6 ブラウザ', 'UNVERIFIED', {b: [bool(x) for x in v_] for b, v_ in PB.items()})
P = {(v, m): [J(f'{A}/perf_{v}_{m}_{k}.json') for k in (1, 2, 3, 4, 5)] for v in ('156', '157') for m in ('legacy', 'shadow')}
if all(all(x) for x in P.values()):
    md = {f'{v}_{m}': stt.median([x['cpuMs'] for x in P[(v, m)]]) for v, m in P}
    for m in ('legacy', 'shadow'):
        r = md[f'157_{m}'] / md[f'156_{m}']; put(f'S32-T6 ヘッドレス {m}：CPU 時間の中央 157 ≦ 156×1.05', r <= 1.05, {'比': round(r, 4), 'CPU ms の中央': {k: round(v) for k, v in md.items()}})
else: put('S32-T6 ヘッドレス', 'UNVERIFIED', {f'{k[0]}_{k[1]}': [bool(x) for x in xs] for k, xs in P.items()})
O = {f'{b}_{y}': J(f'{B}/ui_{b}_{y}.json') for b in ('O57zg1', 'O57zg2') for y in ('1y', '2y')}
put('S32-T6 観察（判定に使わない）：シーズン終わりのセーブの大きさ・読みこみ・ヒープ・3つの画面の時間', 'INFO', {k: ({'saveBytes': u.get('saveBytes'), 'loadMs': u.get('loadMs'), 'heapAfterLoadMB': u.get('heapAfterLoadMB'), 'heapEndMB': u.get('heapEndMB'), 'saveMs': (u.get('save') or {}).get('ms'), '画面 ms': {s: (u.get('steps', {}).get(s) or {}).get('ms') for s in ('haikyu', 'ci4plog', 'catcher')}} if u else None) for k, u in O.items()})

# ---- S32-T7：時計の値を外した hashX
cp = J(B + '/clockprobe.json')
def t3(n): return lastjson(f'{B}/t3_{n}.log')
if not cp or not isinstance(cp.get('exclude'), list):
    put('S32-T7 時計の欄の調べ（C と D でちがう所 0・2回でそろわない欄がすべて時計で変わる）', 'UNVERIFIED' if not cp else False, {'clockprobe': bool(cp), 'cond1': cp and cp.get('cond1_CDsame'), 'cond2': cp and cp.get('cond2_allRealInClock'), 'unexplained': cp and cp.get('unexplained')})
    put('S32-T7(a)', 'UNVERIFIED', 'clockprobe の条件が成り立たない'); put('S32-T7(b)', 'UNVERIFIED', 'clockprobe の条件が成り立たない')
else:
    put('S32-T7 時計の欄の調べ（C と D でちがう所 0・2回でそろわない欄がすべて時計で変わる）', True, {'外す欄': cp['exclude'], 'AB の欄の数': len(cp['AB']['paths']), 'CE の欄の数': len(cp['CE']['paths'])})
    tool = {}
    for d in ('1', '0'):
        a, b = t3(f'O57zf4_d{d}_c1'), t3(f'O57zf4_d{d}_c2'); tool[d] = bool(a and b and a['perDayX'] == b['perDayX'] and a['hash'] == b['hash'])
    put('S32-T7 道具の確かめ：O57zf4 を2回で hashX が6日とも同じ（描く・描かない）', all(tool.values()), tool)
    def same(x, y, nm):
        if not (x and y): return 'UNVERIFIED', {nm: [bool(x), bool(y)]}
        ok = x['perDayX'] == y['perDayX'] and x['hash'] == y['hash'] and x['simRandPerDay'] == y['simRandPerDay'] and not x['errors'] and not y['errors']
        return ok, {'hashX': [x['hashX'], y['hashX']], 'hash': [x['hash'], y['hash']], 'sim': x['simRandPerDay'] == y['simRandPerDay'], '誤り': [len(x['errors']), len(y['errors'])], 'clk の置きかえ（最後の日）': [x['perDayX'][-1].split(':')[-1], y['perDayX'][-1].split(':')[-1]]}
    for tag, l, r_ in (('a', 'O57zf4_d{d}_c1', 'O57zf5_d{d}'), ('b', 'O57zg1_d{d}', 'O57zg2_d{d}')):
        for d in ('1', '0'):
            ok, v = same(t3(l.format(d=d)), t3(r_.format(d=d)), tag)
            if not all(tool.values()): ok = 'UNVERIFIED'; v = {'理由': '道具の確かめが通らない', **(v if isinstance(v, dict) else {})}
            put(f'S32-T7({tag}) d{d}：' + ('O57zf4 と O57zf5（足した欄・ci4Mode・時計の欄を外す）' if tag == 'a' else 'O57zg1 と O57zg2（時計の欄だけ外す）'), ok, v)

# ---- S32-T8：state_hash と canvas_qa
for d in ('1', '0'):
    x, y = lastjson(f'{B}/sh_O57zg1_d{d}.log'), lastjson(f'{B}/sh_O57zg2_d{d}.log')
    if x and y: put(f'S32-T8 state_hash d{d}', x['hash'] == y['hash'] and x['simRandPerDay'] == y['simRandPerDay'] and len(x['errors']) == len(y['errors']) == 0, {'hash': [x['hash'], y['hash']], 'sim': x['simRandPerDay'] == y['simRandPerDay'], '誤り': [len(x['errors']), len(y['errors'])], '画面の乱数（比べない・参考）': 'same' if x['uiRandPerDay'] == y['uiRandPerDay'] else 'DIFF'})
    else: put(f'S32-T8 state_hash d{d}', 'UNVERIFIED', {'O57zg1': bool(x), 'O57zg2': bool(y)})
qd = txt(B + '/qa_diff.txt'); na, nm = re.findall(r'新しい A・B（許可なし）: (\d+)', qd), re.findall(r'after に無い測定: (\d+)', qd)
put('S32-T8 canvas_qa（新しい A・B 0・after に無い測定 0）', (na[-1] == '0' and nm[-1] == '0') if (na and nm) else 'UNVERIFIED', {'TOTAL': [l for l in qd.splitlines() if l.startswith('TOTAL')][-1:]})

# ---- S32-T9：第3段.1 の試験をこの版で（合否と数が第3段.1 と同じ）
SKIP = re.compile(r'^(ms|sec|time|elapsed|hd|hdNew|hdOld|tmp|path|file|dir)$|Ms$|Sec$')   # 時間・場所の欄だけ外す（数は外さない）
def strip(v):
    if isinstance(v, dict): return {k: strip(x) for k, x in v.items() if not SKIP.search(k)}
    if isinstance(v, list): return [strip(x) for x in v]
    return v
for nm, old, new in (('t4_legacy', R3 + '/s31_a/t4_legacy.json', A + '/t4_legacy.json'), ('t4_phys', R3 + '/s31_a/t4_phys.json', A + '/t4_phys.json'), ('t5r', R3 + '/測りなおし/t5r.json', A + '/t5r.json'), ('t6', R3 + '/s31_a/t6.json', A + '/t6.json')):
    a, b = J(old), J(new)
    if a and b:
        ca = {c['id']: (c.get('st'), strip(c.get('v'))) for c in a.get('checks', [])}; cb = {c['id']: (c.get('st'), strip(c.get('v'))) for c in b.get('checks', [])}
        stdiff = [(k, (ca.get(k) or [None])[0], (cb.get(k) or [None])[0]) for k in sorted(set(ca) | set(cb)) if (ca.get(k) or [None])[0] != (cb.get(k) or [None])[0]]
        vdiff = [k for k in sorted(set(ca) & set(cb)) if json.dumps(ca[k][1], sort_keys=True) != json.dumps(cb[k][1], sort_keys=True)]
        put(f'S32-T9 {nm}：合否と数が第3段.1 と同じ', not stdiff and not vdiff, {'合否がちがう': stdiff, '数がちがう項目': vdiff, '157': {k: v[0] for k, v in cb.items()}})
    else: put(f'S32-T9 {nm}', 'UNVERIFIED', {'第3段.1': bool(a), '157': bool(b)})

print('まとめ', json.dumps({s: [i for i, x in res if x == s] for s in ('PASS', 'FAIL', 'UNVERIFIED', 'INFO')}, ensure_ascii=False))
