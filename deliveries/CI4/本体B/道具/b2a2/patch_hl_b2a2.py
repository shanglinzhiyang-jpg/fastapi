# CI4 本体B-2a-2：ヘッドレスの README の strict の節に、次の球の計画の直しと集計の新しい値を書き足す（計画 CI4_BODY_B2a2_PLAN.md §1.1）。
# python3 -I patch_hl_b2a2.py <headlessDir>。直す前の文がちょうど1つ無ければ止める。headless-api.js は変えない（getCi4Guard は B-2a のまま。値が増えるだけ）。
import sys, os
F = os.path.join(sys.argv[1], 'README.md')
s = open(F, encoding='utf-8').read()
a = "- 「自動」は監督の明示の指定が無い球。strict の試合で `auto.reqCenter`・`auto.agrCenter`・`auto.altCenter` が 0 でなければ不具合。"
if s.count(a) != 1: print('PATCH_FAIL anchor', s.count(a)); sys.exit(1)
if 'B-2a-2' in s: print('ALREADY'); sys.exit(0)
add = a + """
- **B-2a-2（headless168〜。計画 CI4_BODY_B2a2_PLAN.md）**：1035 FINAL の次の球の計画（カウントが進んだときの分岐。判断の記録の `audit.plan` の `endZ`・`routes`、生中継の「次球の分岐と予測失点」、分析の「打席の計画」）からも、strict の自動の判断では中央を外す（凍結区間の文は変えず、外から包む）。B-2a（headless167）では、計画に中央が出て、その値が 1035 の候補の順位の値（routeQ）にも入っていた（要求・合意の中央は 0）。そのため **strict の試合の結果は headless167 と変わる**（legacy は同じ）。
- `getCi4Guard` の `auto` に、記録の次の球の計画の数 `planN`・終わりの球が中央の数 `planEndCenter`・分岐の候補の数 `planRouteN`・分岐の候補が中央の数 `planRouteCenter` と、`guard.cont`（次の球の計画を中央抜きで計算した判断の数）を足した。strict の試合で `planEndCenter`・`planRouteCenter` が 0 でなければ不具合。`ver.guard` は 'ci4g-strict-2'。"""
s = s.replace(a, add); open(F, 'w', encoding='utf-8').write(s); print('PATCH_OK')
