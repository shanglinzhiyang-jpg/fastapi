#!/bin/bash
# CI4 PRG2 PRG-2.3：ui（prg2_ui.js）の 2 回目・3 回目（計画 D44：3 回回して 3 回とも合格が要る）。列 C（prg2_lane_c.sh）が終わるのを待ってから回す。
#  1 回目は列 C の ui（ui.json・ui.log・ui/）。それを ui_1回目.json・ui_1回目.log・ui_1回目_shots に写し、2 回目・3 回目も同じ道具・同じ引数で ui.json に書いて、それぞれ ui_2回目.*・ui_3回目.* に写す
#  （判定の台本は ui.json＝3 回目を読む。報告には 3 回とも書く）。O57zh4d のときと同じ手順を台本にした。書いた時刻はファイルの保存の時刻を見ること。
source /home/user/fastapi/deliveries/CI4/PRG2/道具/prg2f/prg2_env.sh   # D46：prg2f の値（O57zh4h） || exit 2
trap 'echo "PRG2_UI_REST_DONE $(date +%T)"' EXIT
until grep -q PRG2_LANE_C_DONE $H/lane_c.out 2>/dev/null; do sleep 20; done
echo "lane C done $(date +%T)"
keep() { local k=$1; cp -p $H/ui.json $H/ui_${k}.json && cp -p $H/ui.log $H/ui_${k}.log && mv $H/ui $H/ui_${k}_shots && echo "KEEP ui_${k}"; }
[ -f $H/ui_1回目.json ] || keep 1回目
for k in 2回目 3回目; do
  [ -f $H/ui_${k}.json ] && { echo "SKIP $k（もうある）"; continue; }
  mkdir -p $H/ui; run browser ui 7200 node $T/prg2_ui.js $F1 $S/$HD $ST $H/ui $H/ui.json --livems 900000
  if [ "$k" = 3回目 ]; then cp -p $H/ui.json $H/ui_${k}.json; cp -p $H/ui.log $H/ui_${k}.log; echo "KEEP ui_${k}（ui.json・ui/ は 3 回目のまま。写真は ui/ にある＝場所が足りないので写さない）"; else keep $k; fi
done
