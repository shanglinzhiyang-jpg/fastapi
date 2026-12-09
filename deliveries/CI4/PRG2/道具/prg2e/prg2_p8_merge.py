# CI4 PRG2 PRG-2.1：P8 の 4 人の審査（部分 A・B・C と水増しの確かめ D）の返事を 1 つの p8_review.json にまとめる（計画 §10 D35 の決め：
# n＝A・B・C の n の和、事実の誤り・不自然は A・B・C の数の和、水増しは A・B・C・D の指摘の文面 ID の和〔重なりは 1 つ〕、verdict は A・B・C が全部 ship かつ水増し 0 のときだけ ship）。
# O57zh4 のときは同じ決めを手で足した（結果/prg2_review/P8_O57zh4/p8_review.json）。O57zh4b から台本にした。書いた時刻はファイルの保存の時刻を見ること。
# 既存の文面（1035 の文）の問題も、手引きのとおり数にふくめる（existing の内訳と、新しい文面だけの数は参考として別に書く。合否は数にふくめた方で決める）。
# D44 の追記 2（O57zh4e の P8 の前。O57zh4d の P15 の指摘 4）：既存の文面の指摘（kind existing）に subKind が無いとき、理由（why）の語で factual・unnatural・dup に分けて
#   factualIds・unnaturalIds に入れる（O57zh4d では C の無作為-36 TAN-01 が subKind なしで factualIds から落ち、台帳 P16 に結ばれなかった）。数（審査役が書いた数）は変えない。
#   分けた物は existingNoSubKind に別に書く。PRG-2.3 の手引きは existing に subKind を必ず書くよう求める。factualIds の組に理由（why）を足す（台帳が中身で CI に結ぶため）。
# D45（PRG-2.4 の P8 の前。O57zh4e のまとめの参考の欄が負の数になった直し）：審査役の返事に existingCounted（数 factualErrors・unnatural に既存の文面の指摘を入れたか。真偽）を持たせる。
#   真なら：既存をふくめた数＝審査役の数、新しい文面だけ＝審査役の数−既存の指摘の数。偽なら：新しい文面だけ＝審査役の数、既存をふくめた数＝審査役の数＋既存の指摘の数。欄が無い部分は真と読む（D44 の手引きの決め）。
#   合否は既存をふくめた数で決める（線は変えない）。両方の数を書く。
# 使い方：python3 -I prg2_p8_merge.py <p8_parts のフォルダ> <出力 p8_review.json>
import json, os, re, sys
P, OUT = sys.argv[1], sys.argv[2]
R = {k: json.load(open(os.path.join(P, f'r_{k}.json'))) for k in 'ABCD'}
parts = {k: {x: R[k].get(x) for x in ('n', 'verdict', 'factualErrors', 'unnatural', 'dupVariants', 'existingIssues', 'meaningsRead', 'variantsRead')} for k in 'ABCD'}
n = sum(int(R[k].get('n') or 0) for k in 'ABC')
factRaw = {k: int(R[k].get('factualErrors') or 0) for k in 'ABC'}; unnRaw = {k: int(R[k].get('unnatural') or 0) for k in 'ABC'}
counted = {k: (R[k].get('existingCounted') is not False) for k in 'ABC'}   # D45：欄が無ければ真（D44 の手引き：既存の指摘も数にふくめる）
def items(k): return [it for it in (R[k].get('items') or []) if isinstance(it, dict)]
def kind(it):
    if it.get('subKind'): return it.get('subKind')
    if it.get('kind') == 'existing':   # D44 の追記 2：subKind の無い既存の文面の指摘は理由の語で分ける
        w = str(it.get('why') or '')
        if re.search(r'factualErrors|事実の誤り|事実の型', w): return 'factual'
        if re.search(r'unnatural|不自然', w): return 'unnatural'
        if re.search(r'dupVariants|水増し', w): return 'dup'
    return it.get('kind')
noSub = [(k, it.get('id'), it.get('variantId'), kind(it)) for k in 'ABC' for it in items(k) if it.get('kind') == 'existing' and not it.get('subKind')]
dupIds = sorted({it.get('variantId') for k in 'ABCD' for it in items(k) if it.get('kind') == 'dup' or (it.get('kind') == 'existing' and kind(it) == 'dup') or k == 'D'} - {None})
factIds = [(k, it.get('id'), it.get('variantId'), it.get('kind'), str(it.get('why') or '')[:400]) for k in 'ABC' for it in items(k) if not it.get('dict') and kind(it) == 'factual']
unnIds = [(k, it.get('id'), it.get('variantId'), it.get('kind')) for k in 'ABC' for it in items(k) if not it.get('dict') and kind(it) == 'unnatural']
exist = {'factual': sum(1 for x in factIds if x[3] == 'existing'), 'unnatural': sum(1 for x in unnIds if x[3] == 'existing')}
exK = {k: {'factual': sum(1 for x in factIds if x[0] == k and x[3] == 'existing'), 'unnatural': sum(1 for x in unnIds if x[0] == k and x[3] == 'existing')} for k in 'ABC'}
fact = sum(factRaw[k] + (0 if counted[k] else exK[k]['factual']) for k in 'ABC')   # 既存をふくめた数（合否に使う）
unn = sum(unnRaw[k] + (0 if counted[k] else exK[k]['unnatural']) for k in 'ABC')
factNew = sum((factRaw[k] - exK[k]['factual']) if counted[k] else factRaw[k] for k in 'ABC'); unnNew = sum((unnRaw[k] - exK[k]['unnatural']) if counted[k] else unnRaw[k] for k in 'ABC')
neg = [k for k in 'ABC' if counted[k] and (factRaw[k] < exK[k]['factual'] or unnRaw[k] < exK[k]['unnatural'])]   # 審査役の数が既存の指摘の数より小さい（数と一覧が合わない）
abcShip = all((R[k].get('verdict') == 'ship') for k in 'ABC')
verdict = 'ship' if (abcShip and len(dupIds) == 0 and fact == 0 and unn <= 0.03 * n) else 'fix'
c = R['C']
out = {'reviewer': '独立した審査役（エージェント 4 人：部分 A・B・C と水増しの確かめ D。文を作った本人ではない。O57zh4 の審査役とは別）',
       'n': n, 'verdict': verdict, 'factualErrors': fact, 'unnatural': unn, 'dupVariants': len(dupIds),
       'dictReviewed': c.get('dictReviewed'), 'dictFactualErrors': c.get('dictFactualErrors'), 'dictUnnatural': c.get('dictUnnatural'), 'dictDupVariants': c.get('dictDupVariants'),
       'parts': parts, 'factualIds': factIds, 'unnaturalIds': unnIds, 'dupIds': dupIds,
       'existingNoSubKind（subKind が無く、理由の語で分けた既存の文面の指摘）': noSub,
       'existingInCounts（既存の 1035 の文面で、数にふくめた物）': exist,
       'newVariantsOnly（参考・合否に使わない）': {'factual': factNew, 'unnatural': unnNew, 'dup': len(dupIds)},
       'existingCounted（D45：審査役が既存の指摘を数に入れたか）': counted, 'rawCounts（審査役の書いた数）': {'factual': factRaw, 'unnatural': unnRaw},
       'countListMismatch（D45：既存を入れたと言うのに数が既存の指摘の一覧より小さい部分。0 でなければ報告に書く）': neg,
       'note': '数は A・B・C の和（既存の文面の問題も手引きのとおり数にふくめた）。水増しは A・B・C・D の指摘の文面 ID の和。verdict は A・B・C が全部 ship かつ事実の誤り 0・不自然 3% 以下・水増し 0 のときだけ ship'}
json.dump(out, open(OUT, 'w'), ensure_ascii=False, indent=1)
print('PRG2_P8_MERGE', json.dumps({k: out[k] for k in ('n', 'verdict', 'factualErrors', 'unnatural', 'dupVariants', 'dictReviewed', 'dictFactualErrors', 'dictUnnatural', 'dictDupVariants')}, ensure_ascii=False),
      json.dumps({k: parts[k]['verdict'] for k in 'ABC'}), json.dumps(out['existingInCounts（既存の 1035 の文面で、数にふくめた物）'], ensure_ascii=False))
