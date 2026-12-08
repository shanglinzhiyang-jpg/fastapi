# CI4 本体B-1：b1_ident.js の出力2つ（前の版・B1 の組み立て）を比べる。python3 -I b1_ident_cmp.py <base.json> <b1.json>。書いた時刻はファイルの保存の時刻を見ること。
# (1) 状態のハッシュ・乱数の指紋・記録の数が同じ。(2) 記録の前からある欄（ver と、計算の時間 us を除く）がすべて同じ（B1 で足した react.agr・react.act・cAct を除いて比べる）。
# (3) B1-T4 の形：react.act があるすべての記録で、6区分の和が 1（誤差 1e-9）、各値が 0〜1。react.agr も同じ。cAct が有限。
import json, sys, math
a, b = [json.load(open(f)) for f in sys.argv[1:3]]
print('state', a['state'] == b['state'], 'rng', a['rng'] == b['rng'], 'total', a['total'], b['total'], 'err', a['summary']['err'], b['summary']['err'], 'engineErrors', a['engineErrors'], b['engineErrors'])
def strip(r):
    r = json.loads(json.dumps(r)); r.pop('cAct', None); r.pop('ver', None); r.pop('us', None)   # us＝計算にかかった時間（実時間で変わる）
    if isinstance(r.get('react'), dict): r['react'].pop('agr', None); r['react'].pop('act', None)
    return r
diff = [i for i, (x, y) in enumerate(zip(a['records'], b['records'])) if strip(x) != strip(y)]
print('前からある欄がちがう記録', len(diff), diff[:5])
if diff: i = diff[0]; print(' 例', json.dumps(strip(a['records'][i]), ensure_ascii=False)[:600]); print(' 例', json.dumps(strip(b['records'][i]), ensure_ascii=False)[:600])
bad, nact, nagr = [], 0, 0
for i, r in enumerate(b['records']):
    for key in ('act', 'agr'):
        v = (r.get('react') or {}).get(key)
        if v is None: continue
        if key == 'act': nact += 1
        else: nagr += 1
        if len(v) != 6 or abs(sum(v) - 1) > 1e-9 or any(not (0 <= x <= 1) for x in v): bad.append((i, key, v))
    if r.get('react', {}).get('act') is not None and not (isinstance(r.get('cAct'), (int, float)) and math.isfinite(r['cAct'])): bad.append((i, 'cAct', r.get('cAct')))
print('react.act の数', nact, 'react.agr の数', nagr, '形が合わない', len(bad), bad[:3])
print('要約の act', json.dumps(b['summary'].get('act'), ensure_ascii=False))
act = b['summary'].get('act') or {}
ok = a['state'] == b['state'] and a['rng'] == b['rng'] and a['total'] == b['total'] and not diff and nact > 0 and not bad and b['summary']['err'] == 0 and act.get('n', 0) + act.get('nul', 0) + act.get('typeMismatch', 0) == b['summary']['n'] and not act.get('nul') and not act.get('typeMismatch')   # 要約は上限で捨てた記録もふくむ（summary.n）
print('B1_IDENT', 'PASS' if ok else 'FAIL')
