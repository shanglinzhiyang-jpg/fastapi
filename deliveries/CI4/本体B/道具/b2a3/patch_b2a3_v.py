# CI4 本体B-2a-3：組み立ての写しの mods の zzci4v（分析タブ「CI4」の欄）と zzci4b（設定の窓の足した行の説明）を直す（計画 deliveries/CI4/本体B/CI4_BODY_B2a3_PLAN.md §1.3・§1.4）。
# python3 -I patch_b2a3_v.py <mods のフォルダ>
#  ・数は変えない（集計の値はガードの CI4G_API が出す物をそのまま出す）。足す行は、ガードの版3 が足した数（guard.cmp・cmpMiss、manual の計画の数）だけ。
#  ・置きかえる元の文がちょうど1回ずつあることを確かめ、無ければ何も書かずに止める（exit 1）。
#  書いた時刻はファイルの保存の時刻を見ること。
import sys, os
M = sys.argv[1]
V = os.path.join(M, 'tm_O53_99_zzci4v.js'); B = os.path.join(M, 'tm_O53_99_zzci4b.js')
v = open(V, encoding='utf8').read(); b = open(B, encoding='utf8').read()
RV = [
    # 指摘4 (c)：3ボールの四球の行の名前（置き場所は変えない）
    ("        ['3ボールになった打席の四球', rateCell(R.threeBall.bb, R.threeBall.pa)]\n",
     "        ['中央でない配球サイン・ピッチアウトの次の球の計画の終わりの球が中央', rateCell(M.signOffPlanEndCenter + M.pitchoutPlanEndCenter, M.signOffPlanN + M.pitchoutPlanN)],\n"
     "        ['中央でない配球サイン・ピッチアウトの次の球の計画の分岐の候補が中央', rateCell(M.signOffPlanRouteCenter + M.pitchoutPlanRouteCenter, M.signOffPlanRouteN + M.pitchoutPlanRouteN)],\n"
     "        ['中央の配球サインの次の球の計画の終わりの球が中央（今までどおり）', rateCell(M.signCenPlanEndCenter, M.signCenPlanN)],\n"
     "        ['3ボールになった打席の四球（申告敬遠を除く全部の球）', rateCell(R.threeBall.bb, R.threeBall.pa)]\n"),
    # 指摘3 の直しの数（ガード版3）
    ("        ['ガード：次の球の計画を中央抜きで計算した判断', nn(G.cont)]\n",
     "        ['ガード：次の球の計画を中央抜きで計算した判断', nn(G.cont)],\n"
     "        ['ガード：比較モデルの候補を中央抜きで選びなおした判断', nn(G.cmp)],\n"
     "        ['ガード：比較モデルの計算しなおしが元とちがった判断', nn(G.cmpMiss)]\n"),
    # 指摘4 (a)
    ("      ['ガード：次の球の計画', '1035 FINAL の次の球の計画（カウントが進んだときの分岐）を、中央を除いて計算した判断の数（strict の自動の判断はすべて）'],\n",
     "      ['ガード：次の球の計画', '1035 FINAL の次の球の計画（カウントが進んだときの分岐）を、中央を除いて計算した自動の判断の数。1035 FINAL が動く設定では strict の自動の判断のすべて。1035 が動かない設定（投打対戦なし・捕手の対抗策が旧）では 0。中央でない配球サイン・ピッチアウトの判断の計画も中央を除くが、ここではなく監督の指定の表に出す'],\n"
     "      ['ガード：比較モデルの候補', '捕手の評価の「比較モデル（各項単独）」（組み立て・適応・試合計画の項だけで見たときの最良）の候補が中央だったので、同じ式で計算しなおして中央以外を選びなおした判断の数。計算しなおしが元とちがった判断は、ガードのあとの第1候補を使い、別に数える'],\n"
     "      ['作りなおした試合', '同じ試合がもう一度始まったときの数。試合采配のイニングの頭からの作りなおし（写しにもどす）は、集計を写しの時にもどしてから数えなおすので、この数は増えない'],\n"),
]
RB = [
    # §1.4：説明の最後の1文字だけの行を出さない（情報は減らさない）
    ("sub: 'legacy・shadow・strict（中央の要求の禁止）を選ぶ' };", "sub: 'モードを選ぶ：legacy・shadow・strict（中央の要求の禁止）' };"),
]
bad = [a[:40] for a, _ in RV if v.count(a) != 1] + [a[:40] for a, _ in RB if b.count(a) != 1]
if bad: print('STOP 置きかえる元の文がちょうど1回ではない：', bad); sys.exit(1)
for a, c in RV: v = v.replace(a, c)
for a, c in RB: b = b.replace(a, c)
open(V, 'w', encoding='utf8').write(v); open(B, 'w', encoding='utf8').write(b)
print('PATCH_B2A3_V OK', len(RV), len(RB))
