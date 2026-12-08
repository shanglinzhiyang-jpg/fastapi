# CI4 第2段.2c-3 の M-T8 の判定（計画 §2・§4.2。試験の前に書いた）。python3 -I p1_c3.py <dir>（ui4_<版>_<1..3>.json を読む）
# 判定：P-1 の1回目（firsts）の全部の値の中央が、O57zf8 で O57zf7 の 1.1 倍以内なら PASS。描きなおし（redraws）の中央は参考。
# ui4 が途中で止まった回（json に P-1 が無い回）は MISSING と書き、残りの値で比べる（数を並べて書く）。書いた時刻はファイルの保存の時刻を見ること。
import json, sys, statistics as st
H = sys.argv[1]; R = {}
for B in ['O57zf7', 'O57zf8']:
    F, D, P = [], [], []
    for k in (1, 2, 3):
        try: d = json.load(open(f'{H}/ui4_{B}_{k}.json'))
        except Exception as e: print('MISSING', B, k, e); continue
        c = [x for x in d.get('checks', []) if x.get('id') == 'P-1']
        if not c: print('NO P-1', B, k); continue
        v = c[0]['v']; F += [x for x in v['firsts'] if x is not None]; D += v['redraws']; P.append(c[0]['st'])
    R[B] = (F, D, P); print(B, 'firsts', F, 'redraws', D, 'P-1（道具の中の判定）', P)
if not (R.get('O57zf7') and R['O57zf7'][0] and R.get('O57zf8') and R['O57zf8'][0]):
    print('M-T8 判定できない（値が無い）'); sys.exit(0)
f7, f8 = st.median(R['O57zf7'][0]), st.median(R['O57zf8'][0]); d7, d8 = st.median(R['O57zf7'][1]), st.median(R['O57zf8'][1])
print('値の数', len(R['O57zf7'][0]), len(R['O57zf8'][0]), '中央 1回目', f7, f8, '比', round(f8 / f7, 3), '（参考）描きなおし', d7, d8, '比', round(d8 / d7, 3))
print('M-T8', 'PASS' if f8 <= f7 * 1.1 else 'FAIL')
