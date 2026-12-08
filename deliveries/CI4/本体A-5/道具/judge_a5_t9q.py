# CI4 本体A-5：A5-T9 の静かな時間の測りなおしの判定（計画 CI4_BODY_A5_PLAN.md §6。結果を見る前に書いた）。
# judge_a5.py の A5-T9 の browser_perf の部分の写し。読む場所を out/ci4a5/q に変え、静かな時間かどうかと、版の差・測りの幅の決め方を足した。予算は A5-T9（＝本体A-4 の A4-T10b）と同じ。
# 使い方：python3 -I judge_a5_t9q.py <scratchpad> <a5_quiet.sh の出力>
# 書いた時刻はファイルの保存の時刻を見ること。
import sys, os, json, re, statistics as stt
S, OUT = sys.argv[1], sys.argv[2]; Q = os.path.join(S, 'out/ci4a5/q')
txt = open(OUT, encoding='utf-8', errors='replace').read()
def J(p):
    try: return json.load(open(p, encoding='utf-8'))
    except Exception: return None
w = re.search(r'A5_Q_WAIT quiet=(\d) waited=(\d+)s others=(\d+)', txt)
quiet_wait = bool(w) and w.group(1) == '1' and w.group(3) == '0'
sb = re.search(r'SHA_BEFORE (.+)', txt); sa = re.search(r'SHA_AFTER (.+)', txt)
sha_same = bool(sb and sa and sb.group(1).strip() == sa.group(1).strip())
L = ['ze7', 'zf6', 'zf6sh', 'ze7b']; Kk = ['bootReadyMs', 'loadStateMs', 'saveMs', 'dayMs', 'frameMedianMs', 'heapAfterDaysMB']
runs = {}; allq = True; problems = []
for k in range(1, 7):
    for b in L:
        n = f'perf_{b}_{k}'; st = re.search(r'==> ' + n + r' \S+ others=\[(\d+)\]', txt); en = re.search(r'EXIT ' + n + r' (\d+) end=\S+ others_end=\[(\d+)\]', txt)
        oth = (int(st.group(1)) if st else -1, int(en.group(2)) if en else -1)
        if oth != (0, 0): allq = False
        if not en or en.group(1) != '0': problems.append(f'{n}: 終わりの印が無いか、0 でない終わり')
        runs[n] = (J(os.path.join(Q, n + '.json')), oth)
quiet = quiet_wait and allq
print(f'QUIET wait={quiet_wait} all_runs_others0={allq} SHA_SAME={sha_same}', w.group(0) if w else 'A5_Q_WAIT なし')
for p in problems: print('PROBLEM', p)
PB = {b: [runs[f'perf_{b}_{k}'][0] for k in range(1, 7)] for b in L}
if not all(all(x) for x in PB.values()):
    print('UNVERIFIED A5-T9q 出力がそろわない', {b: [bool(x) for x in v] for b, v in PB.items()}); sys.exit(0)
md = {b: {k: stt.median([x['summary'][k] for x in PB[b]]) for k in Kk} for b in L}; Z, Lg, Sh = md['ze7'], md['zf6'], md['zf6sh']
lim = {'bootReadyMs': ('×', 1.05), 'loadStateMs': ('×', 1.05), 'saveMs': ('×', 1.05), 'dayMs': ('×', 1.02), 'frameMedianMs': ('×', 1.10), 'heapAfterDaysMB': ('+', 5)}
okf = lambda X, k, base: X[k] <= base[k] * lim[k][1] if lim[k][0] == '×' else X[k] <= base[k] + lim[k][1]
items = {k: okf(Lg, k, Z) for k in Kk}; same = {k: okf(md['ze7b'], k, Z) for k in Kk}
def lab(k):
    if items[k]: return '予算の内'
    return '版による差が残る' if same[k] else '測りの幅が予算より大きい（未確認）'
for k in Kk:
    print(f'ITEM {k} O57ze7 {Z[k]}・O57zf6 {Lg[k]}・O57ze7 の2つ目 {md["ze7b"][k]}・予算 {lim[k][0]}{lim[k][1]} → O57zf6 {"内" if items[k] else "外"}・同じ版どうし {"内" if same[k] else "外"} → {lab(k)}')
if not quiet: dec = '未確認（静かな時間にならなかった）'
elif all(items.values()): dec = '静かな時間では、legacy の予算の内'
else: dec = '予算の外の項目がある：' + '・'.join(f'{k}＝{lab(k)}' for k in Kk if not items[k])
print('A5-T9q legacy の予算（6回の中央）', dec)
print('A5-T9q shadow の1フレームの間隔 ≦ legacy×1.10', 'PASS' if Sh['frameMedianMs'] <= Lg['frameMedianMs'] * 1.10 else 'FAIL', {'shadow': Sh['frameMedianMs'], 'legacy': Lg['frameMedianMs']}, '' if quiet else '（静かな時間でない）')
print('6回の値', json.dumps({b: {k: [x['summary'][k] for x in PB[b]] for k in Kk} for b in L}, ensure_ascii=False))
print('中央', json.dumps(md, ensure_ascii=False))
