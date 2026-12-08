#!/bin/bash
# CI4 本体B-2a-4：試験の列（計画 deliveries/CI4/本体B/CI4_BODY_B2a4_PLAN.md §2 の U・T2〜T8・T12）。heavy.sh を通す。T9（性能）は b2a4_quiet.sh、T10 は回帰試験 r133。書いた時刻はファイルの保存の時刻を見ること。
#  bash b2a4_lanes.sh hl|t6|t12|ui|all
source /home/user/fastapi/deliveries/CI4/本体B/道具/b2a4/b2a4_env.sh || exit 2
( cd $S/harness && node inputs_protect.js check ) > $H/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
W=${1:-all}
if [ $W = hl ] || [ $W = all ]; then run hl hl 5400 node $D4/b2a4_hl.js $S/$HD $S/$BHD $H/hlwork $H/hl.json --games 30; fi
if [ $W = t6 ] || [ $W = all ]; then
  run hl t6_2004 10800 node $D4/b2a4_season.js $S/$HD $H/t6_2004_601.json --mode default --year 2004 --seed 601 --span season
  run hl t6_2011 10800 node $D4/b2a4_season.js $S/$HD $H/t6_2011_602.json --mode default --year 2011 --seed 602 --span season
fi
if [ $W = t12 ] || [ $W = all ]; then run hl t12 14400 node $D4/b2a4_prg1season.js $S/$HD $H/t12 --mode default --year 2004 --seed 601 --opts "$AI5" --call 1 --dict $DICT --e1 1; fi
if [ $W = ui ] || [ $W = all ]; then run browser ui 5400 node $D4/b2a4_ui.js $F1 $H/ui $H/ui.json; fi
echo "B2A4_LANES_DONE $W $(date +%T)"
