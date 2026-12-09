#!/bin/bash
# CI4 PRG2 PRG-2（prg1_lane_a2.sh の写し。計画 §10 D22）：列 A2（ヘッドレス。記録の後半：h5 2011 strict 601 AI2・h6 2011 legacy 602 AI5・h7 2013 strict 602 AI4・h8 2013 legacy 601 AI3b）＋ same_hl（P2。土台 PRG-0）。
# 書いた時刻はファイルの保存の時刻を見ること。
source /home/user/fastapi/deliveries/CI4/PRG2/道具/prg2f/prg2_env.sh   # D46：prg2f の値（O57zh4h） || exit 2
trap 'echo "PRG2_LANE_A2_DONE $(date +%T)"' EXIT
( cd $S/harness && node inputs_protect.js check ) > $H/inputs_a2.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
[ -f $S/$HD/engine.js ] && [ -f $S/$BHD/engine.js ] || { echo "STOP $HD・$BHD が無い"; exit 1; }
run hl p2_same_hl 5400 node $K/same_hl.js $S/$HD $S/$BHD
run hl h5 10800 node $T/prg2_season.js $S/$HD $H/h5 --mode strict --year 2011 --seed 601 --opts "$AI2" --call 1 --dict $DICT --e1 1
run hl h6 10800 node $T/prg2_season.js $S/$HD $H/h6 --mode legacy --year 2011 --seed 602 --opts "$AI5" --call 1 --dict $DICT --e1 1
run hl h7 10800 node $T/prg2_season.js $S/$HD $H/h7 --mode strict --year 2013 --seed 602 --opts "$AI4" --call 1 --dict $DICT --e1 1
run hl h8 10800 node $T/prg2_season.js $S/$HD $H/h8 --mode legacy --year 2013 --seed 601 --opts "$AI3b" --call 1 --dict $DICT --e1 1
