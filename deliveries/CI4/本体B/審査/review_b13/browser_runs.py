# B13-T11 審査：B13-T9 ブラウザの1回ごとの値（静かな時間の q/perf_*・gc_*）を、測った順・時刻・others・load と一緒に並べる。
# 中央・予算の比・同じ版どうし（zg3b）の幅・順の位置ごとの値・ヘッドレスの静かな時間の値も出す。読むだけ（判定の台本の出力ではない）。
# python3 -I browser_runs.py <結果/b13>
import json, sys, os, re, statistics as st
D = sys.argv[1]; Q = os.path.join(D, 'q'); qt = open(os.path.join(D, 'b13_quiet2.out'), encoding='utf-8', errors='replace').read()
L = ['zg3', 'zg5', 'zg5sh', 'zg3b']; K = ['bootReadyMs', 'loadStateMs', 'saveMs', 'dayMs', 'frameMedianMs', 'heapAfterDaysMB']
lim = {'bootReadyMs': ('x', 1.05), 'loadStateMs': ('x', 1.05), 'saveMs': ('x', 1.05), 'dayMs': ('x', 1.02), 'frameMedianMs': ('x', 1.10), 'heapAfterDaysMB': ('+', 5)}
starts = {m.group(1): (m.group(2), m.group(3), m.group(4)) for m in re.finditer(r'==> (\S+) (\S+) others=\[(\d+)\] quiet=\d load=(\S+)', qt)}
ends = {m.group(1): (m.group(2), m.group(3), m.group(4)) for m in re.finditer(r'EXIT (\S+) (\d+) end=(\S+) others_end=\[(\d+)\]', qt)}
print('## 測った順（perf）。周 k の中の位置 j、版、時刻、始めの others・load、終わりの値・others')
P = {b: {} for b in L}
for k in range(1, 7):
    for j in range(4):
        b = L[(j + k - 1) % 4]; n = f'perf_{b}_{k}'; x = json.load(open(os.path.join(Q, n + '.json')))
        s = x['summary']; P[b][k] = (j, s, x.get('runs'))
        print(k, j, b, starts.get(n), ends.get(n), {q: s[q] for q in K}, 'runs', s.get('runs', x.get('runs')))
print('## 版ごとの1回ごとの値（周 1〜6）と中央')
md = {}
for b in L:
    md[b] = {}
    for q in K:
        xs = [P[b][k][1][q] for k in range(1, 7)]; md[b][q] = st.median(xs)
        print(b, q, xs, '中央', md[b][q], '最小', min(xs), '最大', max(xs))
print('## 予算（zg3 に対して）：この版 legacy（zg5）と同じ版どうし（zg3b）')
for q in K:
    t, v = lim[q]; base = md['zg3'][q]; bud = base * v if t == 'x' else base + v
    print(q, 'zg3', base, '予算', round(bud, 3), 'zg5', md['zg5'][q], 'ok', md['zg5'][q] <= bud, '比', round(md['zg5'][q] / base, 4), '| zg3b', md['zg3b'][q], 'ok', md['zg3b'][q] <= bud, '比', round(md['zg3b'][q] / base, 4))
print('## 周の中の位置 j ごとの dayMs・saveMs（どの版も）')
for q in ('dayMs', 'saveMs'):
    for j in range(4):
        xs = [(b, k, P[b][k][1][q]) for b in L for k in range(1, 7) if P[b][k][0] == j]
        print(q, '位置', j, '中央', st.median([v for _, _, v in xs]), xs)
print('## 版ごとの位置（周 1〜6）')
for b in L: print(b, [P[b][k][0] for k in range(1, 7)])
print('## 対の比べ（同じ周の zg5 と zg3。周ごとの比）')
for q in ('dayMs', 'saveMs'):
    r = [round(P['zg5'][k][1][q] / P['zg3'][k][1][q], 4) for k in range(1, 7)]; r2 = [round(P['zg3b'][k][1][q] / P['zg3'][k][1][q], 4) for k in range(1, 7)]
    print(q, 'zg5/zg3', r, '中央', st.median(r), '| zg3b/zg3', r2, '中央', st.median(r2))
print('## GC のあとのヒープ（gc_*）')
for b in L:
    xs = [json.load(open(os.path.join(Q, f'gc_{b}_{k}.json')))['summary']['heapAfterGCMB'] for k in range(1, 7)]
    print(b, xs, '中央', st.median(xs))
print('## 静かな時間の印')
bad = [n for n in list(starts) if not n.startswith('hl_') and (starts[n][1] != '0' or n not in ends or ends[n][0] != '0' or ends[n][2] != '0')]
print('ブラウザの回の数', len([n for n in starts if not n.startswith('hl_')]), '始め・終わりの others が 0 でない・終わりの値が 0 でない回', bad)
print('load の範囲（ブラウザの始め）', min(float(starts[n][2]) for n in starts if not n.startswith('hl_')), max(float(starts[n][2]) for n in starts if not n.startswith('hl_')))
