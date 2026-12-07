# 直し版 RL1：rl_probe.js の記録を O57zc9（前）と O57zd1（後）で比べ、RL-2・RL-3・RL-10 の合否を出す。基準は work/rl/RL_PLAN.md（試験の前に決めた）。
# 書いた時刻はファイルの保存の時刻を見ること。使い方：python3 -I rl_cmp.py <probe前.json> <probe後.json> <saveload前.json> <saveload後.json>
import json, sys

def run0(f):
    d = json.load(open(f, encoding='utf-8'))
    return d['runs'][0] if d.get('runs') else {}

pa, pb, sa, sb = (run0(f) for f in sys.argv[1:5])
res = []
def put(code, ok, msg):
    res.append((code, ok)); print(f"{code} {'PASS' if ok else 'FAIL'}  {msg}")

ra, rb = pa.get('relief') or {}, pb.get('relief') or {}
print('relief 前:', ra.get('at'), ra.get('label'), (ra.get('state') or {}).get('pitcher'), '／後:', rb.get('at'), rb.get('label'), (rb.get('state') or {}).get('pitcher'))
print('errs 前', len(pa.get('errs', [])), '後', len(pb.get('errs', [])), '／end 前', pa.get('end'), '後', pb.get('end'))
same_relief = ra.get('at') == rb.get('at') and ra.get('label') == rb.get('label') and ra.get('label') is not None
ta = {x['k']: x['tr'] for x in pa.get('rtrace', []) if x.get('tr')}
tb = {x['k']: x['tr'] for x in pb.get('rtrace', []) if x.get('tr')}
R = rb.get('at')
# 継投の打席：継投の次の段から、打者が変わるまで（守りの打席の知らせのまま）
ks = sorted(tb)
first = ks[1] if len(ks) > 1 else None
bat1 = tb[first]['bat'] if first is not None else None
pa_steps = []
for k in ks[1:]:
    t = tb[k]
    if t['bat'] != bat1 or t['side'] != 'pit': break
    pa_steps.append(k)
print('継投の打席の段:', pa_steps, '打者', bat1)

# RL-2：継投の打席のすべての段で ePid＝Fpit＝swPid、ePc＝0
bad = []
for k in pa_steps:
    t = tb[k]
    if not (t['ePid'] == t['Fpit'] and (t['swPid'] in (None, t['Fpit'])) and t['ePc'] == 0): bad.append((k, t['ePid'], t['Fpit'], t['swPid'], t['ePc']))
sw_set = [k for k in pa_steps if tb[k]['swPid'] is not None]
pre_same = R in ta and R in tb and ta[R] == tb[R]
put('RL-2', bool(pa_steps) and not bad and bool(sw_set) and pre_same and same_relief,
    f"後の版：継投の打席 {len(pa_steps)} 段で ePid＝Fpit＝swPid・ePc＝0（合わない段 {bad[:3]}）。swPid がある段 {len(sw_set)}。継投の段（{R}）は前後で同じ：{pre_same}。継投の手順が同じ：{same_relief}")
# 前の版の同じ段（くらべ）
for k in pa_steps[:3]:
    t = ta.get(k) or {}
    print(f"  前の版 段{k}：ePid {t.get('ePid')} Fpit {t.get('Fpit')} ePc {t.get('ePc')} logE {t.get('logE')} logF {t.get('logF')}")
    t = tb[k]
    print(f"  後の版 段{k}：ePid {t.get('ePid')} Fpit {t.get('Fpit')} ePc {t.get('ePc')} logE {t.get('logE')} logF {t.get('logF')}")

# RL-3：試合の状態が同じ
keys = ['kind', 'side', 'inn', 'Fpit', 'Fpc', 'bat', 'swPid', 'pi', 'cnt', 'lastQ', 'logF', 'cmdPit', 'lead']
diff = []
for k in sorted(set(ta) | set(tb)):
    a, b = ta.get(k), tb.get(k)
    if a is None or b is None: diff.append((k, 'missing')); continue
    for key in keys:
        if a.get(key) != b.get(key): diff.append((k, key))
    if k not in pa_steps:
        for key in ['ePid', 'ePc', 'logE']:
            if a.get(key) != b.get(key): diff.append((k, key + '(継投の打席の外)'))
fa, fb = pa.get('fin'), pb.get('fin')
fin_same = fa is not None and fa == fb and fa.get('done') is True
steps_same = pa.get('steps') == pb.get('steps')
put('RL-3', not diff and fin_same and steps_same and not pa.get('errs') and not pb.get('errs'),
    f"段の数 前 {len(ta)}・後 {len(tb)}、ちがう所 {diff[:5]}。試合を最後まで進めた結果が同じ：{fin_same}"
    + (f"（前 {fa.get('as')}-{fa.get('hs')}・後 {fb.get('as')}-{fb.get('hs')}、投手 {len((fa or {}).get('pitch') or {})} 人、試合の単位で {fa.get('n')} 回）" if fa and fb and 'as' in fa and 'as' in fb else f"（前 {fa}・後 {fb}）")
    + f"。記録をやめるまでの段の数が同じ：{steps_same}。画面の誤り 前 {len(pa.get('errs', []))}・後 {len(pb.get('errs', []))}")
if fa and fb and fa != fb:
    for key in ['done', 'n', 'hs', 'as', 'ls', 'pitch', 'log']:
        if fa.get(key) != fb.get(key): print('   fin のちがい:', key)

# RL-10：1035 の一球の途中保存から戻したとき
la, lb = sa.get('saveload') or {}, sb.get('saveload') or {}
print('途中保存 前の版:', json.dumps(la, ensure_ascii=False)[:600])
print('途中保存 後の版:', json.dumps(lb, ensure_ascii=False)[:600])
aft = lb.get('after') or {}
ok10 = lb.get('saved') is True and lb.get('loaded') is True and aft.get('curPid') is not None and aft.get('curPid') == aft.get('Fpit') and aft.get('swPid') in (None, aft.get('Fpit')) and aft.get('Fpit') == (lb.get('before') or {}).get('Fpit')
put('RL-10', ok10, f"後の版：保存 {lb.get('saved')}・戻す {lb.get('loaded')}、戻したあと V.cur の投手 {aft.get('curPid')}・守備の投手 {aft.get('Fpit')}・次の球の投手 {aft.get('swPid')}")

# RL-7：写真
sh = {sc: v.get('shots') for sc, v in (pb.get('scenes') or {}).items()}
sha = {sc: v.get('shots') for sc, v in (pa.get('scenes') or {}).items()}
print('写真 前:', sha, '／後:', sh)
print('SUMMARY', ' '.join(f"{c}={'PASS' if o else 'FAIL'}" for c, o in res))
