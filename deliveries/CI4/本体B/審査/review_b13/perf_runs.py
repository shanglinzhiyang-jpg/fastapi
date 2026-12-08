# B13-T11 審査：B13-T9 のヘッドレスの1回ごとの CPU ms と中央・比（高負荷のなかの t/a と、静かな時間の q/hl）。
# あわせて、静かな時間の記録（b13_quiet2.out）の各回の始め・終わりの others と終わりの値、PERF の ok・n。読むだけ（判定の台本の出力ではない）。
# nice -n 19 python3 -I perf_runs.py <out/ci4b13>
import json, sys, os, re, statistics as st
O = sys.argv[1]
qt = open(os.path.join(O, 'b13_quiet2.out'), encoding='utf-8', errors='replace').read()
for lab, d in (('高負荷のなか（t/a。参考）', os.path.join(O, 't', 'a')), ('静かな時間（q/hl）', os.path.join(O, 'q', 'hl'))):
    print('##', lab); md = {}
    for v in ('160', '164'):
        for m in ('legacy', 'shadow'):
            xs = []
            for k in range(1, 6):
                f = os.path.join(d, f'perf_{v}_{m}_{k}.json')
                xs.append(json.load(open(f)) if os.path.exists(f) else None)
            if not all(xs): print(v, m, 'そろっていない', [bool(x) for x in xs]); continue
            md[(v, m)] = st.median([x['cpuMs'] for x in xs])
            print(v, m, 'cpuMs', [round(x['cpuMs']) for x in xs], '中央', round(md[(v, m)]), 'ok', all(x.get('ok') is True for x in xs), 'n', sorted(set(x.get('n') for x in xs)))
    if len(md) == 4:
        print('比 shadow164/legacy164', round(md[('164', 'shadow')] / md[('164', 'legacy')], 4), '比 shadow164/shadow160', round(md[('164', 'shadow')] / md[('160', 'shadow')], 4),
              '参考 legacy164/legacy160', round(md[('164', 'legacy')] / md[('160', 'legacy')], 4))
print('## 静かな時間の記録の行（ヘッドレス）')
w = re.search(r'B13_Q_WAIT[^\n]*', qt); print(w.group(0) if w else '待ちの行が無い')
bad = []
for k in range(1, 6):
    for m in ('legacy', 'shadow'):
        for v in ('160', '164'):
            n = f'hl_perf_{v}_{m}_{k}'; a = re.search(r'==> ' + n + r' \S+ others=\[(\d+)\]', qt); e = re.search(r'EXIT ' + n + r' (\d+) end=\S+ others_end=\[(\d+)\]', qt)
            if not (a and e and a.group(1) == '0' and e.group(1) == '0' and e.group(2) == '0'): bad.append((n, a and a.group(1), e and e.group(1), e and e.group(2)))
print('始め・終わりの others が 0 で、終わりの値が 0 でない回', bad)
print('## 静かな時間の記録の行（ブラウザ。いまある分）')
for pre in ('perf', 'gc'):
    st_ = re.findall(r'==> (' + pre + r'_\w+?_\d) \S+ others=\[(\d+)\]', qt); en = re.findall(r'EXIT (' + pre + r'_\w+?_\d) (\d+) end=\S+ others_end=\[(\d+)\]', qt)
    print(pre, '始めた', len(st_), '終わった', len(en), '始めの others が 0 でない', [x for x in st_ if x[1] != '0'], '終わりが 0 でない', [x for x in en if x[1] != '0' or x[2] != '0'])
print('B13_Q_DONE の行', re.findall(r'B13_Q_DONE[^\n]*', qt))
