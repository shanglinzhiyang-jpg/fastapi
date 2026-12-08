# CI4 第2段.2c-3：M-T5（止める列が透けない）の判定。計画 deliveries/CI4/第2段.2c3/CI4_S2_2c3_PLAN.md §2。試験の前に書いた。書いた時刻はファイルの保存の時刻を見ること。
# python3 -I judge_c3.py <O57zf7_1.json> <O57zf8_1.json> <O57zf7_2.json> <O57zf8_2.json>（ci4k_ui9.js の出力）
# 基準：この版（O57zf8）の2回とも、4つの画面（縦 390・320 × 全試合・保存中の試合）の、見えていて（firstW > 0）横に動く（scroll）表すべてで、
#   止める列の本文のセルの背景が不透明（opaque）、奇数の行（bgOdd）が rgb(16, 26, 51)、偶数の行（bgEven）が rgb(23, 33, 57)。
#   前の版（O57zf7）の値は並べて書くだけ（判定に使わない）。横に動かない表の値も参考に書く。
import json, sys
o1, n1, o2, n2 = [json.load(open(f))['data'] for f in sys.argv[1:5]]
VIEWS = ['390_all', '390_ai', '320_all', '320_ai']; ODD, EVEN = 'rgb(16, 26, 51)', 'rgb(23, 33, 57)'
def vis(d, v): return [t for t in d.get(v, {}).get('tables', []) if (t.get('firstW') or 0) > 0]
def check(d):
    res, bad, n = {}, [], 0
    for v in VIEWS:
        rows = []
        for t in vis(d, v):
            k = f"{t['id']}{t['table']}"; ok = bool(t.get('opaque')) and t.get('bgOdd') == ODD and (t.get('bgEven') == EVEN or (t.get('rows') or 0) < 2)
            rows.append({'t': k, 'scroll': t.get('scroll'), 'opaque': t.get('opaque'), 'odd': t.get('bgOdd'), 'even': t.get('bgEven'), 'ok': ok})
            if t.get('scroll'):
                n += 1
                if not ok: bad.append((v, k))
        res[v] = rows
    return res, bad, n
r1, b1, c1 = check(n1); r2, b2, c2 = check(n2)
for name, r in (('この版1', r1), ('この版2', r2), ('前の版1（参考）', check(o1)[0]), ('前の版2（参考）', check(o2)[0])):
    for v in VIEWS:
        print(name, v, json.dumps([x for x in r[v]], ensure_ascii=False))
print('横に動く表の数', c1, c2, '合わない', b1, b2)
ok = c1 > 0 and c2 > 0 and not b1 and not b2
print('M-T5', 'PASS' if ok else 'FAIL')
print('JUDGE_C3_DONE')
