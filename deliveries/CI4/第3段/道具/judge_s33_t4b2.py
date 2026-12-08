# CI4 第3段.3 の S33-T4 の回しなおしの判定（judge_s33.py の S33-T4 の部分をそのまま切り出し、読む場所だけ out/s33/b2 に変えた。基準は変えない。結果を見たあとで作った。回しなおしの5回が全部終わった 05:58:36 のあとに作り、06:00:59 に commit した。はじめ「回しなおしの前に作った」と書いたのを、審査 S33-T6 の軽4 を受けて直した。判定の中身は変えていない）。もとの頭の注：CI4 第3段.3 の判定（S33-T1〜S33-T5）。計画 deliveries/CI4/第3段/CI4_S3_3_PLAN.md §3 の基準を、そのまま機械で当てる。試験の結果を見る前に書いた。
# judge_s32.py の S32-T5〜T7 の書き方を写し、S33 の足した条件（U15・行き来・savingLeft・catcherMark・文字のハッシュ・save.ok・静かな時間）を足した。
# 書いた時刻はファイルの保存の時刻を見ること。
# python3 -I judge_s33.py <scratchpad>   → 1項目1行（PASS／FAIL／UNVERIFIED／INFO と根拠の JSON）、最後に「まとめ」
import json, os, re, sys, statistics as stt
S = sys.argv[1]
B = S + '/out/s33/b2'  # 回しなおしの出力（s33_ui_fix.js）
res = []
def put(i, ok, v=None):
    st = ok if isinstance(ok, str) else ('PASS' if ok else 'FAIL'); res.append((i, st)); print(st, i, json.dumps(v, ensure_ascii=False, default=str)[:1800])
def J(f):
    try: return json.load(open(f, encoding='utf-8'))
    except Exception: return None
def txt(f):
    try: return open(f, encoding='utf-8', errors='replace').read()
    except Exception: return ''
def lastjson(f):
    L = [l for l in txt(f).splitlines() if l.startswith('{')]
    try: return json.loads(L[-1]) if L else None
    except Exception: return None
def unit(f):
    t = txt(f); m = re.findall(r'^UNIT_(PASS|FAIL) (\d+)', t, re.M)
    return {'end': m[-1] if m else None, 'fail': re.findall(r'^FAIL (U\d+)', t, re.M), 'pass': re.findall(r'^PASS (U\d+)', t, re.M)} if t else None

# ---- S33-T4：足した値のあるセーブで3つの画面（捕手の印・文字のハッシュ・本当のセーブ）
U = {f'{b}_{y}': J(f'{B}/ui_{b}_{y}.json') for b, y in (('O57zg2', '1y'), ('O57zg1', '1y'), ('O57zf4', '1y'), ('O57zg2', '2y'), ('O57zg1', '2y'))}
def stp(u, s): return ((u or {}).get('steps') or {}).get(s) or {}
if all(U.values()):
    okv = {}
    for k, u in U.items():
        okv[k] = {'誤り': u.get('errN'), 'fatal': bool(u.get('fatal')), '配球分析': stp(u, 'haikyu').get('ok'), 'CI4 の欄': stp(u, 'ci4plog').get('ok'), '捕手': stp(u, 'catcher').get('ok'), '捕手の印': stp(u, 'catcher').get('catcherMark'),
                  'save.ok': (u.get('save') or {}).get('ok'), 'hx のある球': sum((c.get('hx') or 0) for c in (u.get('cols') or []))}
    a1 = all(v['誤り'] == 0 and not v['fatal'] and v['配球分析'] and v['CI4 の欄'] and v['捕手'] and isinstance(v['捕手の印'], dict) and all(v['捕手の印'].values()) for v in okv.values())
    a2 = okv['O57zg1_1y']['hx のある球'] >= 1 and okv['O57zg2_1y']['hx のある球'] >= 1
    hs = {}
    for y in ('1y', '2y'):
        g1, g2 = U[f'O57zg1_{y}'], U[f'O57zg2_{y}']
        hs[y] = {'配球分析': stp(g1, 'haikyu').get('boxTextHash') == stp(g2, 'haikyu').get('boxTextHash') and stp(g1, 'haikyu').get('boxTextHash') is not None,
                 'CI4 の欄': stp(g1, 'ci4plog').get('bodyTextHash') == stp(g2, 'ci4plog').get('bodyTextHash') and stp(g1, 'ci4plog').get('bodyTextHash') is not None,
                 '捕手': stp(g1, 'catcher').get('textHash') == stp(g2, 'catcher').get('textHash') and stp(g1, 'catcher').get('textHash') is not None}
    a3 = all(all(v.values()) for v in hs.values())
    a4 = all(v['save.ok'] for v in okv.values())
    put('S33-T4（回しなおし：s33_ui_fix.js）3つの画面（5回とも誤り 0・3つとも開けた・捕手の印4つ・zg1／zg2 の列に hx 1・zg1 と zg2 で3つの文字のハッシュが同じ・本当のセーブ3回とも誤りなし）', a1 and a2 and a3 and a4,
        {'版ごと': okv, '誤りと開けた印': a1, 'hx': a2, '文字が同じ': hs, 'セーブ': a4})
else: put('S33-T4（回しなおし：s33_ui_fix.js）', 'UNVERIFIED', {k: bool(u) for k, u in U.items()})
def obs(u):
    if not u: return None
    sv = (u.get('save') or {}).get('ms') or []
    return {'saveBytes': u.get('saveBytes'), 'loadMs': u.get('loadMs'), 'セーブ ms（3回）': sv, 'セーブ ms の中央': stt.median(sv) if sv else None, 'CDP ヒープ（読みこみ後・終わり・GC後）': [(u.get(k) or {}).get('usedMB') for k in ('heapCdpAfterLoad', 'heapCdpEnd', 'heapCdpAfterGC')],
            '画面 ms': {s: stp(u, s).get('ms') for s in ('haikyu', 'ci4plog', 'catcher')}}
for tag, pre in (('列の中（回しなおし）', 'ui'),):
    O = {f'{b}_{y}': J(f'{B}/{pre}_{b}_{y}.json') for b in ('O57zg1', 'O57zg2') for y in ('1y', '2y')} if pre == 'ui' else {f'{b}_{y}': J(f'{B}/{pre}_{b}_{y}.json') for b in ('zg1', 'zg2') for y in ('1y', '2y')}
    ob = {k: obs(u) for k, u in O.items()}; note = {}
    for y in ('1y', '2y'):
        k1, k2 = (f'O57zg1_{y}', f'O57zg2_{y}') if pre == 'ui' else (f'zg1_{y}', f'zg2_{y}')
        x, z = ob.get(k1), ob.get(k2)
        if x and z and x['セーブ ms の中央'] and z['セーブ ms の中央']:
            gx, gz = x['CDP ヒープ（読みこみ後・終わり・GC後）'][2], z['CDP ヒープ（読みこみ後・終わり・GC後）'][2]
            note[y] = {'セーブが zg1×1.05 をこえる（注意）': z['セーブ ms の中央'] > x['セーブ ms の中央'] * 1.05, 'GC後のヒープが zg1+5MB をこえる（注意）': (gx is not None and gz is not None and gz > gx + 5)}
    put(f'S33-T4 観察（判定に使わない。{tag}）：シーズン終わりのセーブの時間・CDP のヒープ・3つの画面の時間。目安をこえたら注意', 'INFO', {'値': ob, '目安': note})


print('まとめ', json.dumps({s: [i for i, x in res if x == s] for s in ('PASS', 'FAIL', 'UNVERIFIED')}, ensure_ascii=False))
