# CI4 第3段.5：計画 CI4_S3_5_PLAN.md §3 の決め方（結果を見る前に書いた）を機械で当てる。結果を見る前に書いた。
# 使い方：python3 -I judge_s35.py <out/s35/q のフォルダ> <q.out>
# 書いた時刻はファイルの保存の時刻を見ること。
import json, os, re, statistics, sys
H, OUT = sys.argv[1], sys.argv[2]
txt = open(OUT, encoding='utf-8', errors='replace').read()
med = statistics.median
wait = re.search(r'S35_Q_WAIT quiet=(\d+) waited=(\d+)s others=(\d+)', txt)
quiet_wait = bool(wait) and wait.group(1) == '1' and wait.group(3) == '0'
sb = re.search(r'SHA_BEFORE (.+)', txt); sa = re.search(r'SHA_AFTER (.+)', txt)
sha_same = bool(sb and sa and sb.group(1).strip() == sa.group(1).strip())
L3 = ['zg1', 'zg2', 'zg1b']; arms = {a: [] for a in L3}; allq = True; problems = []
for k in range(1, 5):
    for j in range(3):
        B = L3[(j + k - 1) % 3]; n = f's35_{B}_{k}'; f = os.path.join(H, n + '.json')
        if not os.path.exists(f): problems.append(f'{n}: 出力なし'); continue
        J = json.load(open(f)); s = J.get('save') or {}
        st = re.search(r'==> ' + n + r' \S+ others=\[(\d+)\] quiet=(\d) load=(\S+)', txt)
        en = re.search(r'EXIT ' + n + r' (\d+) end=\S+ others_end=\[(\d+)\] load=(\S+)', txt)
        oth = (int(st.group(1)) if st else -1, int(en.group(2)) if en else -1)
        if oth != (0, 0): allq = False
        ms, sm = s.get('ms') or [], s.get('strMs') or []
        r = {'n': n, 'ms': ms, 'str': sm, 'ret': s.get('ret'), 'ls': s.get('ls'), 'errN': J.get('errN'), 'saveErrs': s.get('errs'),
             'c1': J.get('content1') or {}, 'cL': J.get('contentLast') or {}, 'others': oth}
        if len(ms) == 5 and len(sm) == 5:
            r['warm'] = med(ms[1:5]); r['first'] = ms[0]; r['strWarm'] = med(sm[1:5]); r['otherWarm'] = med([ms[i] - sm[i] for i in range(1, 5)])
        else: problems.append(f'{n}: セーブ {len(ms)} 回・文字列 {len(sm)} 回（5回でない）')
        if J.get('errN'): problems.append(f'{n}: 誤り {J.get("errN")}')
        arms[B].append(r)
        print(f'RUN {n} save={ms} str={sm} ret={r["ret"]} ls={r["ls"]} warm={r.get("warm")} first={r.get("first")} strWarm={r.get("strWarm")} otherWarm={r.get("otherWarm")} len={r["c1"].get("len")} sha={r["c1"].get("sha")} lenLast={r["cL"].get("len")} shaLast={r["cL"].get("sha")} errN={r["errN"]} others={oth}')
for p in problems: print('PROBLEM', p)
quiet = quiet_wait and allq
print(f'QUIET wait={quiet_wait} all_runs_others0={allq} SHA_SAME={sha_same}')
# S35-1 書く中身
c = {a: [(r['c1'].get('len'), r['c1'].get('sha')) for r in arms[a]] for a in L3}
v12 = set(c['zg1'] + c['zg1b']); v2 = set(c['zg2'])
same_ver = len(v12 | v2) == 1 and None not in [x[0] for x in v12 | v2]
firstlast = [r['n'] for a in L3 for r in arms[a] if (r['c1'].get('len'), r['c1'].get('sha')) != (r['cL'].get('len'), r['cL'].get('sha'))]
print('S35-1', '書く中身は版で同じ' if same_ver else '書く中身が版でちがう', {'O57zg1': sorted(v12, key=str), 'O57zg2': sorted(v2, key=str)}, '1回目と5回目がちがう回', firstlast)
if not same_ver and arms['zg1'] and arms['zg2']:
    a, b = arms['zg1'][0]['c1'], arms['zg2'][0]['c1']
    for lv in ('top', 'npb'):
        da, db = a.get(lv) or {}, b.get(lv) or {}
        diff = {k: (da.get(k), db.get(k)) for k in sorted(set(da) | set(db)) if da.get(k) != db.get(k)}
        print(f'S35-1 キーごとの長さのちがい（{lv}、O57zg1 の1回目 → O57zg2 の1回目）', diff)
# S35-2 書いた先
bad2 = [r['n'] for a in L3 for r in arms[a] if not (r['ret'] and all(x is True for x in r['ret']) and r['ls'] and all(x is False for x in r['ls']))]
print('S35-2', 'どの回も IndexedDB に書いた（戻り値 true・localStorage なし）' if not bad2 else 'ちがう回がある', bad2)
# S35-3・S35-4・S35-5
def armv(a, key):
    xs = [r[key] for r in arms[a] if key in r]; return (med(xs) if len(xs) == 4 else None), xs
def decide(key, name):
    m1, x1 = armv('zg1', key); m2, x2 = armv('zg2', key); mb, xb = armv('zg1b', key)
    print(f'{name} 4回 O57zg1 {x1} → {m1}・O57zg2 {x2} → {m2}・O57zg1 の2つ目 {xb} → {mb}')
    if None in (m1, m2, mb): return f'{name} 未確認（4回そろわない）'
    r2, rb = m2 / m1, mb / m1
    if not quiet: d = '未確認（静かな時間にならなかった）'
    elif m2 <= m1 * 1.05: d = '目安の内（静かな時間・この回し方では、版による差は目安の内）'
    elif mb <= m1 * 1.05: d = '版による差が残る'
    else: d = '測りの幅が目安より大きい（未確認）'
    return f'{name} 比 O57zg2/O57zg1 {r2:.4f}・同じ版どうし {rb:.4f}（目安 ×1.05） → {d}'
print(decide('warm', 'S35-3 セーブ（2〜5回目の中央）'))
print(decide('strWarm', 'S35-4 文字列にするだけ（2〜5回目の中央）'))
print(decide('otherWarm', 'S35-4 セーブ − 文字列にするだけ（2〜5回目の中央）'))
for a in L3:
    m, xs = armv(a, 'first'); print(f'S35-5 1回目のセーブ（観察） {a} {xs} → {m}')
