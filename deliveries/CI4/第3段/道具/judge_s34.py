# CI4 第3段.4 の判定（S34-T1〜S34-T6）。計画 deliveries/CI4/第3段/CI4_S3_4_PLAN.md §2 の基準を、そのまま機械で当てる。試験の結果を見る前に書いた（judge_s32.py・judge_s33.py の写しから）。
# 書いた時刻はファイルの保存の時刻を見ること。
# python3 -I judge_s34.py <scratchpad>   → 1項目1行（PASS／FAIL／UNVERIFIED／INFO と根拠の JSON）、最後に「まとめ」
import json, os, re, sys, statistics as stt, subprocess, difflib
S = sys.argv[1]
A, B = S + '/out/s34/a', S + '/out/s34/b'; A2, B2, B3 = S + '/out/s32/a', S + '/out/s32/b', S + '/out/s33/b'; BLD = S + '/out/s34'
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

# ---- S34-T1：組み立て（差が zplog の直した2行だけ・ほかのファイル同じ・乱数の関数の数・ガード）
bo = txt(BLD + '/build.out')
m1 = S + '/work/s32/mods_O57zg2/tm_O53_99_zplog.js'; m2 = S + '/work/s34/mods_O57zg4/tm_O53_99_zplog.js'
mod = set(); nmod = None
try:
    dl = [l for l in difflib.unified_diff(open(m1, encoding='utf-8').read().splitlines(), open(m2, encoding='utf-8').read().splitlines(), lineterm='', n=0) if l[:1] in '+-' and not l.startswith(('+++', '---'))]
    mod = {l[1:].strip() for l in dl}; nmod = len(dl)
except Exception: mod = None
def diff_lines(f):
    return [l[2:].strip() for l in txt(f).splitlines() if l[:2] in ('< ', '> ')]
hl = diff_lines(BLD + '/build/diff_O57zg2_O57zg4.diff'); el = diff_lines(BLD + '/build/engine_diff_157_O57zg4.diff')
hout = [l for l in hl if mod is None or l not in mod]
eout = [l for l in el if (mod is None or l not in mod) and not l.startswith('/* DOT-NPB エンジン（ヘッドレス用・自動生成）。もとのゲーム: dot-npb.O57zg') and not l.startswith('return { NPB_factory, meta: {"source":"dot-npb.O57zg')]
# 直した2行：(A) kmDaily の包みの1行が置きかわり（- 1・+ 1）、(B) 1行が足される（+ 1）。zplog の差は3行のはず
ok1 = mod is not None and nmod == 3 and len(hl) > 0 and not hout and not eout and 'DIFF_FILE' not in bo and 'refused/WARNING 0' in bo and '乱数の関数の数がちがう所 0' in bo and 'BUILD_S34_DONE' in bo and 'FIX_S34_OK 2' in bo
put('S34-T1 組み立て（差が zplog の直した2行だけ・ほかのファイル同じ・乱数の関数の数・ガード）', ok1, {'zplog の差の行（3 のはず）': nmod, 'html の差の行': len(hl), 'zplog に無い html の行': hout[:3], 'エンジンの差の行': len(el), 'zplog に無いエンジンの行（頭と meta を除く）': eout[:3], 'DIFF_FILE': 'DIFF_FILE' in bo, 'refused/WARNING 0': 'refused/WARNING 0' in bo, '乱数': '乱数の関数の数がちがう所 0' in bo, 'FIX_S34_OK 2': 'FIX_S34_OK 2' in bo})

# ---- S34-T2：単体の試験
u4, u2 = txt(A + '/unit_zg4.txt'), txt(A + '/unit_zg2.txt')
put('S34-T2 単体の試験 O57zg4 で UNIT_PASS 17（FAIL 0）', ('UNIT_PASS 17' in u4 and not re.search(r'^FAIL ', u4, re.M)) if u4 else 'UNVERIFIED',
    {'O57zg4': re.findall(r'^UNIT_\w+ \d+', u4, re.M), '参考 O57zg2 の FAIL（U16・U17 の見こみ）': re.findall(r'^FAIL (U\d+)', u2, re.M)})

# ---- S34-T3：legacy・shadow で変わらない（157 の側は第3段.2 の列 out/s32/a の出力）
sh = txt(A + '/same_hl.log')
put('S34-T3 same_hl headless162 headless157', ('SAME-ALL PASS' in sh) if sh else 'UNVERIFIED', {'行': [l for l in sh.splitlines() if 'SAME-ALL' in l][-1:]})
q7, q2 = A2 + '/quick_157.json', A + '/quick_162.json'
if os.path.exists(q7) and os.path.exists(q2):
    p = subprocess.run(['python3', '-I', S + '/work/ci4e/t22/qcmp22.py', q7, q2], capture_output=True, text=True); o = p.stdout + p.stderr
    open(A + '/qcmp22.txt', 'w', encoding='utf-8').write(o); n = re.findall(r'ちがう所 (\d+)', o)
    put('S34-T3 ci4_quick の比べ（qcmp22）のちがう所 0', (n[-1] == '0') if n else 'UNVERIFIED', {'ちがう所': n[-1:]})
else: put('S34-T3 ci4_quick の比べ（qcmp22）', 'UNVERIFIED', {'157': os.path.exists(q7), '162': os.path.exists(q2)})
for t in ('fix2', 'memo', 'own2', 'shB'):
    a, b = J(f'{A2}/{t}_157.json'), J(f'{A}/{t}_162.json')
    if a and b and stmap(a) and stmap(b):
        ma, mb = stmap(a), stmap(b); d = [(k, ma.get(k), mb.get(k)) for k in sorted(set(ma) | set(mb)) if ma.get(k) != mb.get(k)]
        put(f'S34-T3 ci4_{t} の合否が headless157 と同じ', not d, {'ちがう': d[:8], '157': dict((s, list(ma.values()).count(s)) for s in set(ma.values())), '162': dict((s, list(mb.values()).count(s)) for s in set(mb.values()))})
    else: put(f'S34-T3 ci4_{t} の合否が headless157 と同じ', 'UNVERIFIED', {'157': bool(a), '162': bool(b)})
a, b = J(f'{A2}/shB_157.json'), J(f'{A}/shB_162.json')
if a and b:
    def at3(d): return {c['id']: {side: {k: ((c.get('v') or {}).get(side) or {}).get(k) for k in ('state', 'save', 'ai1035', 'plog', 'done', 'n')} for side in ('legacy', 'shadow')} for c in d.get('checks', []) if str(c.get('id', '')).startswith('A-T3')}
    x, y = at3(a), at3(b)
    put('S34-T3 ci4_shB の A-T3 の値（state・save・ai1035・plog のハッシュ、done・n）が 157 と同じ', bool(x) and x == y, {'157': x, '162': y})
else: put('S34-T3 ci4_shB の A-T3 の値', 'UNVERIFIED', {'157': bool(a), '162': bool(b)})

# ---- S34-T4：キャッシュの大きさとメモリ
c2, c7 = J(A + '/cache_162.json'), J(A + '/cache_157.json')
if c2 and c7 and not c2.get('err') and not c7.get('err'):
    af, bf = c2.get('after') or {}, c2.get('before') or {}
    keysIn = set(af.get('cacheKeys') or []) <= set(af.get('yearsInSave') or []) and '2004' not in (af.get('cacheKeys') or [])
    zero04 = af.get('bytes04') == 0 and af.get('yChars04') == 0 and not af.get('cached04')
    r = [bf.get('rows05'), af.get('rows05cached'), af.get('rows05rebuilt'), (c7.get('before') or {}).get('rows05'), (c7.get('after') or {}).get('rows05cached'), (c7.get('after') or {}).get('rows05rebuilt')]
    rows = r[0] is not None and len(set(r)) == 1
    pre = bf.get('np04') and bf.get('np05') and '2004' in (bf.get('cacheKeys') or [])   # 前提：2004・2005 の列を作れて、kmDaily の前は 2004 がキャッシュにあった
    put('S34-T4 headless162：kmDaily のあと PLOG_CACHE の鍵がセーブにある年だけ（2004 なし）・2004 の列のバイト数と年の記録の文字 0・2005 の列の中身がキャッシュあり／作りなおし／157 で同じ', (keysIn and zero04 and rows) if pre else 'UNVERIFIED',
        {'前提（2004・2005 の列・kmDaily の前に 2004 がある）': bool(pre), '鍵': af.get('cacheKeys'), 'セーブの年': af.get('yearsInSave'), '鍵がセーブの年だけ': keysIn, '2004 のバイト・文字': [af.get('bytes04'), af.get('yChars04')], '2005 の列のハッシュ（162 前・あり・作りなおし、157 前・あり・作りなおし）': r, 'gc': c2.get('gc')})
    a7 = c7.get('after') or {}
    put('S34-T4 観察（判定に使わない）：GC のあとのヒープ（MB）と、157 で 2004 の列が持ちつづけるバイト数', 'INFO',
        {'162 前・後・消したあと': [bf.get('heapMB'), af.get('heapMB'), af.get('heapAfterClearMB')], '157 前・後・消したあと': [(c7.get('before') or {}).get('heapMB'), a7.get('heapMB'), a7.get('heapAfterClearMB')],
         '157 の kmDaily のあとの鍵': a7.get('cacheKeys'), '157 で 2004 の列のバイト・年の記録の文字': [a7.get('bytes04'), a7.get('yChars04')], '2004 の列（kmDaily の前、162・157）': [bf.get('bytes04'), (c7.get('before') or {}).get('bytes04')]})
else: put('S34-T4', 'UNVERIFIED', {'162': (c2 or {}).get('err', bool(c2)), '157': (c7 or {}).get('err', bool(c7))})

# ---- S34-T5：画面（state_hash は第3段.2 の列 out/s32/b、3つの画面は第3段.3 の列 out/s33/b の O57zg2 と比べる）
for d in ('1', '0'):
    x, y = lastjson(f'{B2}/sh_O57zg2_d{d}.log'), lastjson(f'{B}/sh_O57zg4_d{d}.log')
    if x and y: put(f'S34-T5 state_hash d{d}（ハッシュ・試合の乱数・誤り 0 が O57zg2 と同じ）', x['hash'] == y['hash'] and x['simRandPerDay'] == y['simRandPerDay'] and len(x['errors']) == len(y['errors']) == 0, {'hash': [x['hash'], y['hash']], 'sim': x['simRandPerDay'] == y['simRandPerDay'], '誤り': [len(x['errors']), len(y['errors'])], '画面の乱数（比べない・参考）': 'same' if x['uiRandPerDay'] == y['uiRandPerDay'] else 'DIFF'})
    else: put(f'S34-T5 state_hash d{d}', 'UNVERIFIED', {'O57zg2': bool(x), 'O57zg4': bool(y)})
def stp(u, s): return ((u or {}).get('steps') or {}).get(s) or {}
for y in ('1y', '2y'):
    g2, g4 = J(f'{B3}/ui_O57zg2_{y}.json'), J(f'{B}/ui_O57zg4_{y}.json')
    if g2 and g4:
        v4 = {'誤り': g4.get('errN'), 'fatal': bool(g4.get('fatal')), '配球分析': stp(g4, 'haikyu').get('ok'), 'CI4 の欄': stp(g4, 'ci4plog').get('ok'), '捕手': stp(g4, 'catcher').get('ok'), '捕手の印': stp(g4, 'catcher').get('catcherMark'), 'save.ok': (g4.get('save') or {}).get('ok')}
        ok_a = v4['誤り'] == 0 and not v4['fatal'] and v4['配球分析'] and v4['CI4 の欄'] and v4['捕手'] and isinstance(v4['捕手の印'], dict) and len(v4['捕手の印']) == 4 and all(v4['捕手の印'].values()) and v4['save.ok']
        hs = {'配球分析': (stp(g2, 'haikyu').get('boxTextHash'), stp(g4, 'haikyu').get('boxTextHash')), 'CI4 の欄': (stp(g2, 'ci4plog').get('bodyTextHash'), stp(g4, 'ci4plog').get('bodyTextHash')), '捕手': (stp(g2, 'catcher').get('textHash'), stp(g4, 'catcher').get('textHash'))}
        ok_h = all(p[0] is not None and p[0] == p[1] for p in hs.values())
        put(f'S34-T5 3つの画面 {y}（誤り 0・3つとも開けた・捕手の印4つ・本当のセーブ3回とも誤りなし・3つの文字のハッシュが O57zg2 と同じ）', ok_a and ok_h, {'O57zg4': v4, 'ハッシュ（O57zg2, O57zg4）': hs})
        put(f'S34-T5 観察（判定に使わない）{y}：セーブの時間・CDP のヒープ・画面の時間', 'INFO', {b: {'saveBytes': u.get('saveBytes'), 'セーブ ms': (u.get('save') or {}).get('ms'), 'CDP ヒープ（読みこみ後・終わり・GC後）': [(u.get(k) or {}).get('usedMB') for k in ('heapCdpAfterLoad', 'heapCdpEnd', 'heapCdpAfterGC')], '画面 ms': {s: stp(u, s).get('ms') for s in ('haikyu', 'ci4plog', 'catcher')}} for b, u in (('O57zg2（第3段.3 の列）', g2), ('O57zg4', g4))})
    else: put(f'S34-T5 3つの画面 {y}', 'UNVERIFIED', {'O57zg2（out/s33/b）': bool(g2), 'O57zg4': bool(g4)})

# ---- S34-T6：性能
P = {(v, m): [J(f'{A}/perf_{v}_{m}_{k}.json') for k in (1, 2, 3, 4, 5)] for v in ('157', '162') for m in ('legacy', 'shadow')}
if all(all(x) for x in P.values()):
    md = {f'{v}_{m}': stt.median([x['cpuMs'] for x in P[(v, m)]]) for v, m in P}
    for m in ('legacy', 'shadow'):
        r = md[f'162_{m}'] / md[f'157_{m}']; put(f'S34-T6 ヘッドレス {m}：CPU 時間の中央 162 ≦ 157×1.05', r <= 1.05, {'比': round(r, 4), 'CPU ms の中央': {k: round(v) for k, v in md.items()}})
else: put('S34-T6 ヘッドレス', 'UNVERIFIED', {f'{k[0]}_{k[1]}': [bool(x) for x in xs] for k, xs in P.items()})
L = ['zg2', 'zg4', 'zg2b']; Kk = ['bootReadyMs', 'loadStateMs', 'saveMs', 'dayMs', 'frameMedianMs', 'heapAfterDaysMB']
PB = {b: [J(f'{B}/perf_{b}_{k}.json') for k in range(1, 7)] for b in L}
if all(all(x) for x in PB.values()):
    md = {b: {k: stt.median([x['summary'][k] for x in PB[b]]) for k in Kk} for b in L}; Z = md['zg2']
    lim = {'bootReadyMs': ('×', 1.05), 'loadStateMs': ('×', 1.05), 'saveMs': ('×', 1.05), 'dayMs': ('×', 1.02), 'frameMedianMs': ('×', 1.10), 'heapAfterDaysMB': ('+', 5)}
    okf = lambda X, k: X[k] <= Z[k] * lim[k][1] if lim[k][0] == '×' else X[k] <= Z[k] + lim[k][1]
    for k in Kk:
        a_, s_ = okf(md['zg4'], k), okf(md['zg2b'], k)
        put(f'S34-T6 ブラウザ {k}（6回の中央、O57zg2 の予算 {lim[k][0]}{lim[k][1]}）', 'PASS' if a_ else ('FAIL' if s_ else 'UNVERIFIED'), {'zg2': Z[k], 'zg4': md['zg4'][k], 'zg2b（同じ版どうし）': md['zg2b'][k], 'zg4 が予算の内': a_, 'zg2b が予算の内': s_})
else: put('S34-T6 ブラウザ', 'UNVERIFIED', {b: [bool(x) for x in v_] for b, v_ in PB.items()})
ot = {}
for l in txt(S + '/out/s34/s34_b.out').splitlines():
    m = re.match(r'^==> (perf_\S+) \S+ others=\[(\d+)\]', l)
    if m: ot[m.group(1)] = int(m.group(2))
put('S34-T6 観察（判定に使わない。計画で前もって書いた測りの弱さ）：ブラウザの性能の回ごとに、始めたときに動いていたほかの重い試験の数', 'INFO', ot)

print('まとめ', json.dumps({s: [i for i, x in res if x == s] for s in ('PASS', 'FAIL', 'UNVERIFIED', 'INFO')}, ensure_ascii=False))
