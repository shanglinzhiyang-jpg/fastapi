# CI4 本体B-1 B1-T4・B1-T5 の判定（計画 §2 の表・§7.8 の定義。基準の数は計画のまま）。python3 -I b1t5_judge.py <val のフォルダ>。書いた時刻はファイルの保存の時刻を見ること。
#  B1-T4：合わせた版のすべての記録で、react.act の6区分の和が 1（誤差 1e-9）、各値が 0〜1（ci4_cal.js 版2の t4）。
#  B1-T5 (a) act の対数損失が v0 より小さい（4つの種のすべて）。(b) ECE ≦ 0.03（合わせた版）。(c) カウントごと（球数 200 以上）の見逃し・空振り・ファウル・インプレーの
#  予測の平均と実際の差がどれも 0.05 以下。(d) 打席の終わり（三振・四球・本塁打）の予測と実際の差が相対で 15% 以内。
import json, sys, os
H = sys.argv[1]; SEEDS = ['2004G', '2011F', '2007G', '2013G']
def ld(k, hd):
    f = os.path.join(H, f'val_{k}_201_{hd}.json')
    return json.load(open(f)) if os.path.exists(f) else None
allok = {'T4': True, 'a': True, 'b': True, 'c': True, 'd': True}; miss = []
for k in SEEDS:
    v0, v1 = ld(k, 'hl_b1v0'), ld(k, 'headless156')
    if not v0 or not v1: miss.append(k); print(k, 'MISSING', 'v0' if not v0 else '', 'v1' if not v1 else ''); continue
    t4 = v1.get('t4') or {}; ta = t4.get('act', {})
    okT4 = bool(ta) and ta.get('n', 0) > 0 and ta.get('bad', 1) == 0
    a0, a1 = v0['act']['logLoss'], v1['act']['logLoss']; okA = a1 < a0
    okB = v1['act']['ece'] <= 0.03
    cw = []
    for ck, B in sorted(v1['byCount'].items()):
        if B['n'] < 200: continue
        for c in ['called', 'whiff', 'foul', 'inplay']:
            d = abs(B['pred'][c] - B['actual'][c])
            if d > 0.05: cw.append((ck, c, round(d, 4)))
    okC = not cw
    P = v1['pa']; dw = []
    for c in ['k', 'walk', 'hr']:
        r = abs(P['pred'][c] - P['actual'][c]) / P['actual'][c] if P['actual'][c] else float('inf')
        if r > 0.15: dw.append((c, round(r, 4)))
    okD = not dw
    for n, o in [('T4', okT4), ('a', okA), ('b', okB), ('c', okC), ('d', okD)]: allok[n] = allok[n] and o
    print(k, f"T4 {'PASS' if okT4 else 'FAIL'} n={ta.get('n')} bad={ta.get('bad')} sumDevMax={ta.get('sumDevMax')} min={ta.get('min')} max={ta.get('max')}",
          f"| (a) {'PASS' if okA else 'FAIL'} v0 {a0:.6f} v1 {a1:.6f} diff {a1-a0:+.6f}", f"| (b) {'PASS' if okB else 'FAIL'} ece {v1['act']['ece']:.4f}（v0 {v0['act']['ece']:.4f}）",
          f"| (c) {'PASS' if okC else 'FAIL'} over={cw[:8]}", f"| (d) {'PASS' if okD else 'FAIL'} rel={[(c, round(abs(P['pred'][c]-P['actual'][c])/P['actual'][c],4)) for c in ['k','walk','hr']]}",
          f"| state v0 {v0['state']} v1 {v1['state']} rng same {v0['rng']==v1['rng']} err v0 {v0['records']['err']} v1 {v1['records']['err']}")
print('B1-T4', 'UNVERIFIED' if miss else ('PASS' if allok['T4'] else 'FAIL'))
for n in 'abcd': print(f'B1-T5({n})', 'UNVERIFIED' if miss else ('PASS' if allok[n] else 'FAIL'))
print('B1-T5', 'UNVERIFIED' if miss else ('PASS' if all(allok[n] for n in 'abcd') else 'FAIL'), 'missing', miss)
