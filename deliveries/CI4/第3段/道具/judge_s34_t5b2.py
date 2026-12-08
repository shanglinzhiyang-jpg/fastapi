# 第3段.4 S34-T5 の3つの画面の回しなおしの判定：judge_s34.py の S34-T5 の3つの画面の部分をそのまま切り出し、読む場所だけ out/s34/b2・out/s33/b2 に変えた物（基準は変えない）。
# 回しなおしの結果（O57zg4 の1年分）が出たあとで作った。書いた時刻はファイルの保存の時刻を見ること。
# CI4 第3段.4 の判定（S34-T1〜S34-T6）。計画 deliveries/CI4/第3段/CI4_S3_4_PLAN.md §2 の基準を、そのまま機械で当てる。試験の結果を見る前に書いた（judge_s32.py・judge_s33.py の写しから）。
# 書いた時刻はファイルの保存の時刻を見ること。
# python3 -I judge_s34.py <scratchpad>   → 1項目1行（PASS／FAIL／UNVERIFIED／INFO と根拠の JSON）、最後に「まとめ」
import json, os, re, sys, statistics as stt, subprocess, difflib
S = sys.argv[1]
B, B3 = S + '/out/s34/b2', S + '/out/s33/b2'   # 回しなおし：直した道具 s33_ui_fix.js の出力（O57zg4 は out/s34/b2、O57zg2 は第3段.3 の回しなおし out/s33/b2）
res = []
def put(i, ok, v=None):
    st = ok if isinstance(ok, str) else ('PASS' if ok else 'FAIL'); res.append((i, st)); print(st, i, json.dumps(v, ensure_ascii=False, default=str)[:1500])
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
def stmap(d):
    L = (d or {}).get('checks') or (d or {}).get('results') or []
    return {(c.get('id') or c.get('name')): (c.get('st') or c.get('status')) for c in L}

def stp(u, s): return ((u or {}).get('steps') or {}).get(s) or {}
for y in ('1y', '2y'):
    g2, g4 = J(f'{B3}/ui_O57zg2_{y}.json'), J(f'{B}/ui_O57zg4_{y}.json')
    if g2 and g4:
        v4 = {'誤り': g4.get('errN'), 'fatal': bool(g4.get('fatal')), '配球分析': stp(g4, 'haikyu').get('ok'), 'CI4 の欄': stp(g4, 'ci4plog').get('ok'), '捕手': stp(g4, 'catcher').get('ok'), '捕手の印': stp(g4, 'catcher').get('catcherMark'), 'save.ok': (g4.get('save') or {}).get('ok')}
        ok_a = v4['誤り'] == 0 and not v4['fatal'] and v4['配球分析'] and v4['CI4 の欄'] and v4['捕手'] and isinstance(v4['捕手の印'], dict) and len(v4['捕手の印']) == 4 and all(v4['捕手の印'].values()) and v4['save.ok']
        hs = {'配球分析': (stp(g2, 'haikyu').get('boxTextHash'), stp(g4, 'haikyu').get('boxTextHash')), 'CI4 の欄': (stp(g2, 'ci4plog').get('bodyTextHash'), stp(g4, 'ci4plog').get('bodyTextHash')), '捕手': (stp(g2, 'catcher').get('textHash'), stp(g4, 'catcher').get('textHash'))}
        ok_h = all(p[0] is not None and p[0] == p[1] for p in hs.values())
        put(f'S34-T5 3つの画面（回しなおし） {y}（誤り 0・3つとも開けた・捕手の印4つ・本当のセーブ3回とも誤りなし・3つの文字のハッシュが O57zg2 と同じ）', ok_a and ok_h, {'O57zg4': v4, 'ハッシュ（O57zg2, O57zg4）': hs})
        put(f'S34-T5 観察（判定に使わない）{y}：セーブの時間・CDP のヒープ・画面の時間', 'INFO', {b: {'saveBytes': u.get('saveBytes'), 'セーブ ms': (u.get('save') or {}).get('ms'), 'CDP ヒープ（読みこみ後・終わり・GC後）': [(u.get(k) or {}).get('usedMB') for k in ('heapCdpAfterLoad', 'heapCdpEnd', 'heapCdpAfterGC')], '画面 ms': {s: stp(u, s).get('ms') for s in ('haikyu', 'ci4plog', 'catcher')}} for b, u in (('O57zg2（第3段.3 の回しなおし）', g2), ('O57zg4', g4))})
    else: put(f'S34-T5 3つの画面（回しなおし） {y}', 'UNVERIFIED', {'O57zg2（out/s33/b2）': bool(g2), 'O57zg4': bool(g4)})


print('まとめ', json.dumps({s: [i for i, x in res if x == s] for s in ('PASS', 'FAIL', 'UNVERIFIED', 'INFO')}, ensure_ascii=False))
