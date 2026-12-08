# CI4 本体B-2a-3：ヘッドレスの README の strict の節に、この版の直し（監督の指定の判断の計画・比較モデルの候補・「作りなおした試合」の意味）を書き足す
# （計画 deliveries/CI4/本体B/CI4_BODY_B2a3_PLAN.md §1.1〜§1.3）。python3 -I patch_hl_b2a3.py <headlessDir>
#  直す前の文（B-2a-2 の行の終わり）がちょうど1つ無ければ止める。headless-api.js は変えない（getCi4Guard の値が増えるだけ）。書いた時刻はファイルの保存の時刻を見ること。
import sys, os
F = os.path.join(sys.argv[1], 'README.md')
s = open(F, encoding='utf-8').read()
a = "strict の試合で `planEndCenter`・`planRouteCenter` が 0 でなければ不具合。`ver.guard` は 'ci4g-strict-2'。"
if 'B-2a-3' in s: print('ALREADY'); sys.exit(0)
if s.count(a) != 1: print('PATCH_FAIL anchor', s.count(a)); sys.exit(1)
add = a + """
- **B-2a-3（headless169〜。計画 CI4_BODY_B2a3_PLAN.md）**：(1) strict の試合で、配球サインの区画が中央でない判断とピッチアウトの判断でも、次の球の計画を中央抜きで計算する（今の球は監督の指定のまま。中央の配球サインの判断の計画は今までどおり）。(2) strict の自動の判断で、捕手の評価の「比較モデル（各項単独）」の候補（判断の `best[1]`〜`best[3]`）が中央のときは、同じ式で項の値を計算しなおして中央以外を選びなおす（計算しなおしが元とちがったら第1候補を使い、`guard.cmpMiss` に数える）。どちらも strict の試合の結果・記録の数を変える（legacy は同じ）。
- `getCi4Guard` の `auto.guard` に `cmp`（比較モデルの候補を選びなおした判断）・`cmpMiss`（計算しなおしが元とちがった判断。0 でなければ不具合）を、`manual` に監督の指定の判断の計画の数（`signOffPlan*`＝中央でない配球サイン、`signCenPlan*`＝中央の配球サイン、`pitchoutPlan*`、`signContM`・`pitchoutContM`）を足した。strict の試合で `signOffPlanEndCenter`・`signOffPlanRouteCenter`・`pitchoutPlanEndCenter`・`pitchoutPlanRouteCenter` が 0 でなければ不具合。`ver.guard` は 'ci4g-strict-3'。
- 「作りなおした試合」（`rebuilt`）は、同じ試合がもう一度始まったときの数。`liveRestoreInning` などで写しにもどしてから作りなおしたときは、集計を写しの時にもどしてから数えなおすので、この数は増えない。"""
s = s.replace(a, add); open(F, 'w', encoding='utf-8').write(s); print('PATCH_OK')
