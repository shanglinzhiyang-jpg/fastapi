# B12-T11 審査：B12-T9 の1回ごとの値（ヘッドレスの CPU ms・ブラウザの6項目）を並べる。読むだけ。
# python3 -I perf_runs.py <結果/b12/t>
import json, sys, os
D = sys.argv[1]
for v in ('159', '160'):
    for m in ('legacy', 'shadow'):
        xs = [json.load(open(os.path.join(D, 'a', f'perf_{v}_{m}_{k}.json'))) for k in range(1, 6)]
        print('hl', v, m, 'cpuMs', [round(x['cpuMs']) for x in xs])
K = ['bootReadyMs', 'loadStateMs', 'saveMs', 'dayMs', 'frameMedianMs', 'heapAfterDaysMB']
for b in ('zg2', 'zg3', 'zg3sh', 'zg2b'):
    xs = [json.load(open(os.path.join(D, 'b', f'perf_{b}_{k}.json'))) for k in range(1, 7)]
    for k in K: print('br', b, k, [x['summary'][k] for x in xs])
