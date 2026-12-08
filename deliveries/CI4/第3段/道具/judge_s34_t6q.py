# 第3段.4 S34-T6 の静かな時間の測りなおしの判定（観察）：judge_s34.py の S34-T6 の部分をそのまま切り出し、読む場所だけ out/s34/q に変えた物（基準は変えない）。
# 測りなおしの結果を見る前に書いた（計画 §6）。もとの S34-T6 の判定（FAIL）は消さない。書いた時刻はファイルの保存の時刻を見ること。
# CI4 第3段.4 の判定（S34-T1〜S34-T6）。計画 deliveries/CI4/第3段/CI4_S3_4_PLAN.md §2 の基準を、そのまま機械で当てる。試験の結果を見る前に書いた（judge_s32.py・judge_s33.py の写しから）。
# 書いた時刻はファイルの保存の時刻を見ること。
# python3 -I judge_s34.py <scratchpad>   → 1項目1行（PASS／FAIL／UNVERIFIED／INFO と根拠の JSON）、最後に「まとめ」
import json, os, re, sys, statistics as stt, subprocess, difflib
S = sys.argv[1]
A = B = S + '/out/s34/q'   # 静かな時間の測りなおし（s34_quiet.sh の出力）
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

# ---- S34-T6：性能
P = {(v, m): [J(f'{A}/perf_{v}_{m}_{k}.json') for k in (1, 2, 3, 4, 5)] for v in ('157', '162') for m in ('legacy', 'shadow')}
if all(all(x) for x in P.values()):
    md = {f'{v}_{m}': stt.median([x['cpuMs'] for x in P[(v, m)]]) for v, m in P}
    for m in ('legacy', 'shadow'):
        r = md[f'162_{m}'] / md[f'157_{m}']; put(f'S34-T6（静かな時間の測りなおし） ヘッドレス {m}：CPU 時間の中央 162 ≦ 157×1.05', r <= 1.05, {'比': round(r, 4), 'CPU ms の中央': {k: round(v) for k, v in md.items()}})
else: put('S34-T6（静かな時間の測りなおし） ヘッドレス', 'UNVERIFIED', {f'{k[0]}_{k[1]}': [bool(x) for x in xs] for k, xs in P.items()})
L = ['zg2', 'zg4', 'zg2b']; Kk = ['bootReadyMs', 'loadStateMs', 'saveMs', 'dayMs', 'frameMedianMs', 'heapAfterDaysMB']
PB = {b: [J(f'{B}/perf_{b}_{k}.json') for k in range(1, 7)] for b in L}
if all(all(x) for x in PB.values()):
    md = {b: {k: stt.median([x['summary'][k] for x in PB[b]]) for k in Kk} for b in L}; Z = md['zg2']
    lim = {'bootReadyMs': ('×', 1.05), 'loadStateMs': ('×', 1.05), 'saveMs': ('×', 1.05), 'dayMs': ('×', 1.02), 'frameMedianMs': ('×', 1.10), 'heapAfterDaysMB': ('+', 5)}
    okf = lambda X, k: X[k] <= Z[k] * lim[k][1] if lim[k][0] == '×' else X[k] <= Z[k] + lim[k][1]
    for k in Kk:
        a_, s_ = okf(md['zg4'], k), okf(md['zg2b'], k)
        put(f'S34-T6（静かな時間の測りなおし） ブラウザ {k}（6回の中央、O57zg2 の予算 {lim[k][0]}{lim[k][1]}）', 'PASS' if a_ else ('FAIL' if s_ else 'UNVERIFIED'), {'zg2': Z[k], 'zg4': md['zg4'][k], 'zg2b（同じ版どうし）': md['zg2b'][k], 'zg4 が予算の内': a_, 'zg2b が予算の内': s_})
else: put('S34-T6（静かな時間の測りなおし） ブラウザ', 'UNVERIFIED', {b: [bool(x) for x in v_] for b, v_ in PB.items()})
ot = {}
for l in txt(S + '/out/s34/q/quiet.out').splitlines():
    m = re.match(r'^==> (perf_\S+) \S+ others=\[(\d+)\]', l)
    if m: ot[m.group(1)] = int(m.group(2))
put('S34-T6（静かな時間の測りなおし） 観察（判定に使わない。計画で前もって書いた測りの弱さ）：ブラウザの性能の回ごとに、始めたときに動いていたほかの重い試験の数', 'INFO', ot)

q = [l for l in txt(S + '/out/s34/q/quiet.out').splitlines() if l.startswith('S34_QUIET_WAIT')]
put('S34-T6（静かな時間の測りなおし）観察：静かな時間が作れたか（quiet=1 なら、測りの間に動いていたほかの重い試験・ブラウザは 0 本のはず）', 'INFO', {'待ち': q, '始めたときにほかが 0 でなかった回': {k: v for k, v in ot.items() if v}})

print('まとめ', json.dumps({s: [i for i, x in res if x == s] for s in ('PASS', 'FAIL', 'UNVERIFIED', 'INFO')}, ensure_ascii=False))
