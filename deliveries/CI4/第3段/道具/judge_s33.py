# CI4 第3段.3 の判定（S33-T1〜S33-T5）。計画 deliveries/CI4/第3段/CI4_S3_3_PLAN.md §3 の基準を、そのまま機械で当てる。試験の結果を見る前に書いた。
# judge_s32.py の S32-T5〜T7 の書き方を写し、S33 の足した条件（U15・行き来・savingLeft・catcherMark・文字のハッシュ・save.ok・静かな時間）を足した。
# 書いた時刻はファイルの保存の時刻を見ること。
# python3 -I judge_s33.py <scratchpad>   → 1項目1行（PASS／FAIL／UNVERIFIED／INFO と根拠の JSON）、最後に「まとめ」
import json, os, re, sys, statistics as stt
S = sys.argv[1]
A, B = S + '/out/s33/a', S + '/out/s33/b'
res = []
def put(i, ok, v=None):
    st = ok if isinstance(ok, str) else ('PASS' if ok else 'FAIL'); res.append((i, st)); print(st, i, json.dumps(v, ensure_ascii=False, default=str)[:1800])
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
def unit(f):
    t = txt(f); m = re.findall(r'^UNIT_(PASS|FAIL) (\d+)', t, re.M)
    return {'end': m[-1] if m else None, 'fail': re.findall(r'^FAIL (U\d+)', t, re.M), 'pass': re.findall(r'^PASS (U\d+)', t, re.M)} if t else None

# ---- S33-T1：単体の試験（U15 を足した 15 項目）
u2, u1, um = unit(A + '/unit_zg2.txt'), unit(A + '/unit_zg1.txt'), unit(A + '/unit_mut.txt')
if u2: put('S33-T1 unit_s33 を O57zg2 のモジュールに当てて UNIT_PASS 15', u2['end'] == ('PASS', '15') and not u2['fail'], u2)
else: put('S33-T1 unit_s33（O57zg2）', 'UNVERIFIED', '出力が無い')
put('S33-T1 参考（判定に使わない）：O57zg1 は U10・U14・U15 が FAIL、G.xs の半分を消した写しは U15 だけ FAIL', 'INFO',
    {'O57zg1': u1 and u1['fail'], 'O57zg1 が期待どおり': bool(u1) and sorted(u1['fail']) == ['U10', 'U14', 'U15'], '写し': um and um['fail'], '写しが期待どおり': bool(um) and um['fail'] == ['U15']})

# ---- S33-T2：行き来の試験（種 101〜108・手の数 6000）
rows, bad = [], 0
for l in txt(A + '/mix.jsonl').splitlines():
    try: rows.append(json.loads(l))
    except Exception: bad += 1
SEEDS = list(range(101, 109))
M = {(r['new'], (r.get('out') or {}).get('seed')): r for r in rows if isinstance(r.get('out'), dict)}
have = all((k, sd) in M for k in ('zg2', 'zg1') for sd in SEEDS)
if rows or bad:
    per = {}
    for sd in SEEDS:
        a, b = M.get(('zg2', sd)), M.get(('zg1', sd))
        per[sd] = {'zg2': a and {k: a['out'].get(k) for k in ('np', 'hx1', 'stale', 'games', 'xbGames', 'switches', 'redo')}, 'zg1': b and {k: b['out'].get(k) for k in ('np', 'hx1', 'stale')}}
    rcok = all(r.get('rc') == 0 for r in rows) and bad == 0 and len(rows) == 16
    if have:
        s2, s1 = sum(M[('zg2', sd)]['out']['stale'] for sd in SEEDS), sum(M[('zg1', sd)]['out']['stale'] for sd in SEEDS)
        hxok = all(M[(k, sd)]['out']['hx1'] > 0 for k in ('zg2', 'zg1') for sd in SEEDS)
        each = all(M[('zg2', sd)]['out']['stale'] <= M[('zg1', sd)]['out']['stale'] for sd in SEEDS)
        put('S33-T2 行き来の試験（16 回とも JSON・hx 1 の球が 1 以上・どの種でも stale(zg2) ≦ stale(zg1)・合計でも ≦）', rcok and hxok and each and s2 <= s1,
            {'16回とも出た': rcok, '読めない行': bad, 'hx1>0': hxok, '種ごとに ≦': each, '合計 stale': {'zg2': s2, 'zg1': s1}, '種ごと': per})
        put('S33-T2 分かっている限り（判定に使わない）：O57zg2 で古い値が付いた球の例（長さがたまたま合う書きなおし）', 'INFO', {sd: M[('zg2', sd)]['out'].get('ex') for sd in SEEDS if M[('zg2', sd)]['out'].get('stale')})
    else: put('S33-T2 行き来の試験', 'UNVERIFIED' if rcok or not rows else False, {'そろわない': [f'{k}_{sd}' for k in ('zg2', 'zg1') for sd in SEEDS if (k, sd) not in M], 'rc': [r.get('rc') for r in rows], '読めない行': bad})
else: put('S33-T2 行き来の試験', 'UNVERIFIED', '出力が無い')

# ---- S33-T3：時計の値を外した hashX（保存を待つ版。S32-T7 のやり直し）
cp = J(B + '/clockprobe.json')
def t3(n): return lastjson(f'{B}/t3_{n}.log')
if not cp or not isinstance(cp.get('exclude'), list):
    put('S33-T3 時計の欄の調べ（C と D でちがう所 0・2回でそろわない欄がすべて時計で変わる）', 'UNVERIFIED',
        {'clockprobe': bool(cp), 'cond1': cp and cp.get('cond1_CDsame'), 'cond2': cp and cp.get('cond2_allRealInClock'), 'unexplained': cp and cp.get('unexplained'), 'CD の欄': cp and (cp.get('CD') or {}).get('paths'),
         '待ち（runs の waits）': cp and {k: v.get('waits') for k, v in (cp.get('runs') or {}).items()}})
    put('S33-T3(a)', 'UNVERIFIED', 'clockprobe の条件が成り立たない（前提の調べが成り立たない＝未確認）'); put('S33-T3(b)', 'UNVERIFIED', 'clockprobe の条件が成り立たない（前提の調べが成り立たない＝未確認）')
else:
    put('S33-T3 時計の欄の調べ（C と D でちがう所 0・2回でそろわない欄がすべて時計で変わる）', True, {'外す欄': cp['exclude'], 'AB の欄の数': len(cp['AB']['paths']), 'CE の欄の数': len(cp['CE']['paths']),
        '待ち（runs の waits）': {k: v.get('waits') for k, v in (cp.get('runs') or {}).items()}})
    tool = {}
    for d in ('1', '0'):
        a, b = t3(f'O57zf4_d{d}_c1'), t3(f'O57zf4_d{d}_c2')
        tool[d] = bool(a and b and a['perDayX'] == b['perDayX'] and a['hash'] == b['hash'] and a.get('savingLeft') == 0 and b.get('savingLeft') == 0)
    put('S33-T3 道具の確かめ：O57zf4 を2回で hashX が6日とも同じ（描く・描かない。どちらも savingLeft 0）', True if all(tool.values()) else 'UNVERIFIED', tool)
    def same(x, y, nm):
        if not (x and y): return 'UNVERIFIED', {nm: [bool(x), bool(y)]}
        if x.get('savingLeft') != 0 or y.get('savingLeft') != 0: return 'UNVERIFIED', {'理由': '状態を取ったときに saving が残っていた（待ちが足りない）', 'savingLeft': [x.get('savingLeft'), y.get('savingLeft')]}
        ok = x['perDayX'] == y['perDayX'] and x['hash'] == y['hash'] and x['simRandPerDay'] == y['simRandPerDay'] and not x['errors'] and not y['errors']
        fd = next((i for i, (p, q) in enumerate(zip(x['perDayX'], y['perDayX'])) if p != q), None)
        return ok, {'hashX': [x['hashX'], y['hashX']], 'hash': [x['hash'], y['hash']], 'sim': x['simRandPerDay'] == y['simRandPerDay'], '誤り': [len(x['errors']), len(y['errors'])], 'ちがう最初の日': fd, 'savingLeft': [x.get('savingLeft'), y.get('savingLeft')]}
    for tag, l, r_ in (('a', 'O57zf4_d{d}_c1', 'O57zf5_d{d}'), ('b', 'O57zg1_d{d}', 'O57zg2_d{d}')):
        for d in ('1', '0'):
            ok, v = same(t3(l.format(d=d)), t3(r_.format(d=d)), tag)
            if not all(tool.values()): ok = 'UNVERIFIED'; v = {'理由': '道具の確かめが通らない', **(v if isinstance(v, dict) else {})}
            put(f'S33-T3({tag}) d{d}：' + ('O57zf4 と O57zf5（足した欄・ci4Mode・時計の欄を外す）' if tag == 'a' else 'O57zg1 と O57zg2（時計の欄だけ外す）'), ok, v)

# ---- S33-T4：足した値のあるセーブで3つの画面（捕手の印・文字のハッシュ・本当のセーブ）
U = {f'{b}_{y}': J(f'{B}/ui_{b}_{y}.json') for b, y in (('O57zg2', '1y'), ('O57zg1', '1y'), ('O57zf4', '1y'), ('O57zg2', '2y'), ('O57zg1', '2y'))}
def stp(u, s): return ((u or {}).get('steps') or {}).get(s) or {}
if all(U.values()):
    okv = {}
    for k, u in U.items():
        okv[k] = {'誤り': u.get('errN'), 'fatal': bool(u.get('fatal')), '配球分析': stp(u, 'haikyu').get('ok'), 'CI4 の欄': stp(u, 'ci4plog').get('ok'), '捕手': stp(u, 'catcher').get('ok'), '捕手の印': stp(u, 'catcher').get('catcherMark'),
                  'save.ok': (u.get('save') or {}).get('ok'), 'hx のある球': sum((c.get('hx') or 0) for c in (u.get('cols') or []))}
    a1 = all(v['誤り'] == 0 and not v['fatal'] and v['配球分析'] and v['CI4 の欄'] and v['捕手'] and isinstance(v['捕手の印'], dict) and all(v['捕手の印'].values()) for v in okv.values())
    a2 = okv['O57zg1_1y']['hx のある球'] >= 1 and okv['O57zg2_1y']['hx のある球'] >= 1
    hs = {}
    for y in ('1y', '2y'):
        g1, g2 = U[f'O57zg1_{y}'], U[f'O57zg2_{y}']
        hs[y] = {'配球分析': stp(g1, 'haikyu').get('boxTextHash') == stp(g2, 'haikyu').get('boxTextHash') and stp(g1, 'haikyu').get('boxTextHash') is not None,
                 'CI4 の欄': stp(g1, 'ci4plog').get('bodyTextHash') == stp(g2, 'ci4plog').get('bodyTextHash') and stp(g1, 'ci4plog').get('bodyTextHash') is not None,
                 '捕手': stp(g1, 'catcher').get('textHash') == stp(g2, 'catcher').get('textHash') and stp(g1, 'catcher').get('textHash') is not None}
    a3 = all(all(v.values()) for v in hs.values())
    a4 = all(v['save.ok'] for v in okv.values())
    put('S33-T4 3つの画面（5回とも誤り 0・3つとも開けた・捕手の印4つ・zg1／zg2 の列に hx 1・zg1 と zg2 で3つの文字のハッシュが同じ・本当のセーブ3回とも誤りなし）', a1 and a2 and a3 and a4,
        {'版ごと': okv, '誤りと開けた印': a1, 'hx': a2, '文字が同じ': hs, 'セーブ': a4})
else: put('S33-T4', 'UNVERIFIED', {k: bool(u) for k, u in U.items()})
def obs(u):
    if not u: return None
    sv = (u.get('save') or {}).get('ms') or []
    return {'saveBytes': u.get('saveBytes'), 'loadMs': u.get('loadMs'), 'セーブ ms（3回）': sv, 'セーブ ms の中央': stt.median(sv) if sv else None, 'CDP ヒープ（読みこみ後・終わり・GC後）': [(u.get(k) or {}).get('usedMB') for k in ('heapCdpAfterLoad', 'heapCdpEnd', 'heapCdpAfterGC')],
            '画面 ms': {s: stp(u, s).get('ms') for s in ('haikyu', 'ci4plog', 'catcher')}}
for tag, pre in (('列の中', 'ui'), ('静かな時間', 'uiq')):
    O = {f'{b}_{y}': J(f'{B}/{pre}_{b}_{y}.json') for b in ('O57zg1', 'O57zg2') for y in ('1y', '2y')} if pre == 'ui' else {f'{b}_{y}': J(f'{B}/{pre}_{b}_{y}.json') for b in ('zg1', 'zg2') for y in ('1y', '2y')}
    ob = {k: obs(u) for k, u in O.items()}; note = {}
    for y in ('1y', '2y'):
        k1, k2 = (f'O57zg1_{y}', f'O57zg2_{y}') if pre == 'ui' else (f'zg1_{y}', f'zg2_{y}')
        x, z = ob.get(k1), ob.get(k2)
        if x and z and x['セーブ ms の中央'] and z['セーブ ms の中央']:
            gx, gz = x['CDP ヒープ（読みこみ後・終わり・GC後）'][2], z['CDP ヒープ（読みこみ後・終わり・GC後）'][2]
            note[y] = {'セーブが zg1×1.05 をこえる（注意）': z['セーブ ms の中央'] > x['セーブ ms の中央'] * 1.05, 'GC後のヒープが zg1+5MB をこえる（注意）': (gx is not None and gz is not None and gz > gx + 5)}
    put(f'S33-T4 観察（判定に使わない。{tag}）：シーズン終わりのセーブの時間・CDP のヒープ・3つの画面の時間。目安をこえたら注意', 'INFO', {'値': ob, '目安': note})

# ---- S33-T5：静かな時間の browser_perf（S32-T6 ブラウザと同じきめ方）
L = ['zg1', 'zg2', 'zg1b']; Kk = ['bootReadyMs', 'loadStateMs', 'saveMs', 'dayMs', 'frameMedianMs', 'heapAfterDaysMB']
PB = {b: [J(f'{B}/perf_{b}_{k}.json') for k in range(1, 7)] for b in L}
qo = txt(B + '/quiet.out'); qw = re.findall(r'^S33_QUIET_WAIT quiet=(\d) waited=(\d+)s others=(\d+)', qo, re.M)
runs = [dict(zip(('n', 'quiet', 'others', 'load'), m)) for m in re.findall(r'^==> (perf_\S+) \S+ quiet=(\d) others=\[(\d+)\] load=(\S+)', qo, re.M)]
if all(all(x) for x in PB.values()) and all(not (x['summary'].get('errors') or []) for v_ in PB.values() for x in v_):
    md = {b: {k: stt.median([x['summary'][k] for x in PB[b]]) for k in Kk} for b in L}; Z = md['zg1']
    lim = {'bootReadyMs': ('×', 1.05), 'loadStateMs': ('×', 1.05), 'saveMs': ('×', 1.05), 'dayMs': ('×', 1.02), 'frameMedianMs': ('×', 1.10), 'heapAfterDaysMB': ('+', 5)}
    okf = lambda X, k: X[k] <= Z[k] * lim[k][1] if lim[k][0] == '×' else X[k] <= Z[k] + lim[k][1]
    for k in Kk:
        a, s_ = okf(md['zg2'], k), okf(md['zg1b'], k)
        put(f'S33-T5 ブラウザ {k}（静かな時間・6回の中央、O57zg1 の予算 {lim[k][0]}{lim[k][1]}）', 'PASS' if a else ('FAIL' if s_ else 'UNVERIFIED'), {'zg1': Z[k], 'zg2': md['zg2'][k], 'zg1b（同じ版どうし）': md['zg1b'][k], 'zg2 が予算の内': a, 'zg1b が予算の内': s_})
else: put('S33-T5 ブラウザ', 'UNVERIFIED', {b: [bool(x) for x in v_] for b, v_ in PB.items()})
put('S33-T5 静かな時間の記録（判定に使わない）', 'INFO', {'待ち': qw[-1:] , '静かでなかった回': [r['n'] for r in runs if r['quiet'] != '1' or r['others'] != '0'], '回の数': len(runs), 'load': [r['load'] for r in runs]})

print('まとめ', json.dumps({s: [i for i, x in res if x == s] for s in ('PASS', 'FAIL', 'UNVERIFIED')}, ensure_ascii=False))
