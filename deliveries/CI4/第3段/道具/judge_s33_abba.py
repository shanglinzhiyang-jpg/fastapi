# CI4 第3段.3：2年分のセーブの時間の ABBA の観察を、計画 CI4_S3_3_PLAN.md §6 の決め方（結果を見る前に書いた）のとおりに機械で当てる。
# 値：1回ごとに本当のセーブ3回の中央、版ごとにその4回の中央。静かな時間（quiet=1・ほかの試験 0）で O57zg2 ≦ O57zg1 ×1.05 なら「目安の内」、こえれば「版による差が残る」。
# 使い方：python3 -I judge_s33_abba.py <b4_abba のフォルダ> <abba.out>
import json, os, re, statistics, sys
H, OUT = sys.argv[1], sys.argv[2]
txt = open(OUT, encoding='utf-8', errors='replace').read()
wait = re.search(r'S33_ABBA_WAIT quiet=(\d+) waited=(\d+)s others=(\d+)', txt)
quiet = bool(wait) and wait.group(1) == '1' and wait.group(3) == '0'
sb = re.search(r'SHA_BEFORE (.+)', txt); sa = re.search(r'SHA_AFTER (.+)', txt)
runs = {'O57zg1': [], 'O57zg2': []}; allq = True
for i, B in enumerate(['O57zg1', 'O57zg2', 'O57zg2', 'O57zg1', 'O57zg1', 'O57zg2', 'O57zg2', 'O57zg1'], 1):
    n = f'abba{i}_{B}'; j = json.load(open(os.path.join(H, n + '.json')))
    ms = (j.get('save') or {}).get('ms') or []
    st = re.search(r'==> ' + n + r' \S+ others=\[(\d+)\] quiet=(\d) load=(\S+)', txt)
    en = re.search(r'EXIT ' + n + r' (\d+) end=\S+ others_end=\[(\d+)\] load=(\S+)', txt)
    oth = (int(st.group(1)) if st else -1, int(en.group(2)) if en else -1)
    if oth != (0, 0): allq = False
    med = statistics.median(ms) if len(ms) == 3 else None
    ok = (j.get('errN') == 0) and med is not None
    runs[B].append(med)
    print(f'RUN {n} save={ms} median={med} bytes={j.get("saveBytes")} heapGC={(j.get("heapCdpAfterGC") or {}).get("usedMB")} errN={j.get("errN")} others={oth} load=({st.group(3) if st else "?"},{en.group(3) if en else "?"}) {"OK" if ok else "BAD"}')
m1 = statistics.median(runs['O57zg1']); m2 = statistics.median(runs['O57zg2'])
print(f'MEDIAN O57zg1 {runs["O57zg1"]} -> {m1}'); print(f'MEDIAN O57zg2 {runs["O57zg2"]} -> {m2}')
print(f'RATIO {m2 / m1:.4f} (目安 ×1.05)')
print(f'QUIET wait={quiet} all_runs_others0={allq} SHA_SAME={bool(sb and sa and sb.group(1).strip() == sa.group(1).strip())}')
if not (quiet and allq): print('DECISION 未確認（静かにならなかった）')
elif m2 <= m1 * 1.05: print('DECISION 目安の内（静かな時間では、版によるセーブの時間の差は目安の内）')
else: print('DECISION 版による差が残る（セーブの中身を別の版で調べる）')
