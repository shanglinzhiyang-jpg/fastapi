# CI4 第2段.1 D-T2(b)：セーブを読みこんだだけ（判断のときの事実が無い）の getReasonAudit を、O57zd4（headless152m）と O57ze1（headless152n）の ci4_quick の出力で比べる。読むだけ。
# 基準（work/ci4e/CI4_S2_PLAN.md の D-T2、試験の前に決めた）：版 v と足した欄のほかは同じ。足した欄は 0 か「値が無い」。
#   足した欄：検査の行 cond.deep・cond.recon、条件の deep・deepFail・diff、deep のまとめ。説明の文 scope は書きかえた（比べない。前と後を出す）。
# 書いた時刻はファイルの保存の時刻を見ること。使い方：python3 -I audcmp2.py <前の quick.json> <後の quick.json>
import json, sys
def aud(f): return json.load(open(f, encoding='utf-8'))['getReasonAudit']['r']
a, b = aud(sys.argv[1]), aud(sys.argv[2])
print(f"版 前 {a.get('v')}・後 {b.get('v')}／試合 {a['games']}・{b['games']}／行 {a['rows']}・{b['rows']}／理由 {a['reasons']}・{b['reasons']}")
added_checks = ('cond.deep', 'cond.recon'); added_cond = ('deep', 'deepFail', 'diff')
def strip(x):
    o = json.loads(json.dumps(x)); [o.pop(k, None) for k in ('v', 'deep', 'scope')]
    o['checks'] = [c for c in o['checks'] if c['id'] not in added_checks]
    o['conds'] = [{k: v for k, v in c.items() if k not in added_cond} for c in o['conds']]
    return o
A, B = strip(a), strip(b)
diff = [k for k in sorted(set(A) | set(B)) if json.dumps(A.get(k), sort_keys=True) != json.dumps(B.get(k), sort_keys=True)]
print('足した欄のほかでちがう上のキー:', diff or 'なし')
for k in diff:
    if isinstance(A.get(k), list):
        for i, (x, y) in enumerate(zip(A[k], B[k])):
            if json.dumps(x, sort_keys=True) != json.dumps(y, sort_keys=True): print('  ', k, i, json.dumps(x, ensure_ascii=False)[:200], '→', json.dumps(y, ensure_ascii=False)[:200]); break
        if len(A[k]) != len(B[k]): print('  ', k, '長さ', len(A[k]), len(B[k]))
ck = {c['id']: c for c in b['checks']}
added_ok = all(k in ck for k in added_checks) and ck['cond.deep']['n'] == 0 and ck['cond.deep']['fail'] == 0 and ck['cond.deep']['skip'] == b['reasons'] \
    and ck['cond.recon']['n'] == 0 and ck['cond.recon']['fail'] == 0 and all(c.get('deep') == 0 and c.get('deepFail') == 0 and c.get('diff') == 0 for c in b['conds']) \
    and b.get('deep', {}).get('reasons') == 0 and b.get('deep', {}).get('missing') == b['reasons']
print('足した欄：', {k: {x: ck[k][x] for x in ('n', 'fail', 'skip')} for k in added_checks if k in ck}, '条件の deep・deepFail・diff がすべて 0:', all(c.get('deep') == 0 and c.get('deepFail') == 0 and c.get('diff') == 0 for c in b['conds']), 'deep:', b.get('deep'))
print('説明の文（前）:', a.get('scope')); print('説明の文（後）:', b.get('scope'))
ok = a['reasons'] == b['reasons'] and not diff and added_ok
print('D-T2b', 'PASS' if ok else 'FAIL')
