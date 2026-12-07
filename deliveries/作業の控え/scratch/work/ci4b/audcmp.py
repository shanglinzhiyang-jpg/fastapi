# CI4 第1段.2 B-T3：理由の検査（getReasonAudit）を、前（headless152j）と後（headless152k）の ci4_quick の出力で比べる。読むだけ。
# 基準（work/ci4b/CI4B_PLAN.md、試験の前に決めた）：条件 abort の不合格 18 → 0。ほかの検査の不合格が増えない。stage.manual の新しい確かめが合格。
# 書いた時刻はファイルの保存の時刻を見ること。使い方：python3 -I audcmp.py <前の quick.json> <後の quick.json>
import json, sys
def aud(f):
    return json.load(open(f, encoding='utf-8'))['getReasonAudit']['r']
a, b = aud(sys.argv[1]), aud(sys.argv[2])
print(f"版 前 {a.get('v')}・後 {b.get('v')}／試合 {a['games']}・{b['games']}／行 {a['rows']}・{b['rows']}／理由 {a['reasons']}・{b['reasons']}")
same_in = a['games'] == b['games'] and a['rows'] == b['rows'] and a['reasons'] == b['reasons']
print('同じ記録を読んだ（試合・行・理由の数が同じ）:', same_in)
print('| 検査 | 前 n・不合格・数えない | 後 n・不合格・数えない |'); print('|---|---|---|')
A = {c['id']: c for c in a['checks']}; B = {c['id']: c for c in b['checks']}
up = []
for k in list(A) + [k for k in B if k not in A]:
    x, y = A.get(k, {}), B.get(k, {})
    print(f"| {k} | {x.get('n')}・{x.get('fail')}・{x.get('skip')} | {y.get('n')}・{y.get('fail')}・{y.get('skip')} |")
    if k not in ('cond', 'stage.manual') and (y.get('fail') or 0) > (x.get('fail') or 0): up.append(k)
CA = {c['cond']: c for c in a['conds']}; CB = {c['cond']: c for c in b['conds']}
print('\n条件ごとに数が変わったもの（n・不合格・数えない）:')
cond_up = []
for k in sorted(set(CA) | set(CB)):
    x, y = CA.get(k, {}), CB.get(k, {})
    if (x.get('n'), x.get('fail'), x.get('skip')) != (y.get('n'), y.get('fail'), y.get('skip')):
        print(f"  {k}: 前 {x.get('n')}・{x.get('fail')}・{x.get('skip')} → 後 {y.get('n')}・{y.get('fail')}・{y.get('skip')}")
    if k != 'abort' and (y.get('fail') or 0) > (x.get('fail') or 0): cond_up.append(k)
for k in sorted(set(CB)):
    if CB[k].get('fail'):
        for e in CB[k].get('ex', [])[:3]: print('   後の不合格の例', k, e.get('row'), e.get('code'), str(e.get('text'))[:60])
ab_a, ab_b = (CA.get('abort') or {}).get('fail'), (CB.get('abort') or {}).get('fail')
man = B.get('stage.manual', {})
print(f"\n条件 abort の不合格：前 {ab_a} → 後 {ab_b}")
print('不合格が増えた検査（cond・stage.manual のほか）:', up or 'なし', '／不合格が増えた条件（abort のほか）:', cond_up or 'なし')
print(f"stage.manual（新しい確かめ）：n {man.get('n')}・不合格 {man.get('fail')}")
for e in (man.get('ex') or [])[:5] if isinstance(man.get('ex'), list) else []: print('   stage.manual の例', e)
print(f"印のついた行：前 {len(a.get('flagged') or [])} → 後 {len(b.get('flagged') or [])}")
ok = same_in and ab_a == 18 and ab_b == 0 and not up and not cond_up and man.get('n', 0) > 0 and man.get('fail') == 0
print('B-T3', 'PASS' if ok else 'FAIL')
