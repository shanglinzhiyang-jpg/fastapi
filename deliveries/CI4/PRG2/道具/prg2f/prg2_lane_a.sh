#!/bin/bash
# CI4 PRG2 PRG-2（prg1_lane_a.sh の写し。計画 §10 D22）：列 A（ヘッドレス。計画 §6 P5・P6・P7・P9 の記録の前半＋P2 の「呼ぶ／呼ばない」）。PRG-0 の列 A・A3 と同じ組（h3 は D14 の組 AI3b）。書いた時刻はファイルの保存の時刻を見ること。
#   h0 2004 strict 601 AI1（10 試合。1035 が動かず理由 0 を確かめる）・h1 2004 strict 601 AI5・h2 2004 legacy 602 AI2・h3 2007 strict 602 AI3b・h4 2007 legacy 601 AI4
#   全部のシーズンで E1（--e1 1：判断のときの写し＝記録の行の欄）を見る（計画 §10 D16）。
#   P2：h1 と同じ組を、命令を呼ばず E1 の包みも入れずに、PRG-1 の版（p2_nocall_new）と土台 PRG-0 の版（p2_nocall_base）で回す。
source /home/user/fastapi/deliveries/CI4/PRG2/道具/prg2f/prg2_env.sh   # D46：prg2f の値（O57zh4h） || exit 2
trap 'echo "PRG2_LANE_A_DONE $(date +%T)"' EXIT
( cd $S/harness && node inputs_protect.js check ) > $H/inputs_a.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
[ -f $S/$HD/engine.js ] && [ -f $S/$BHD/engine.js ] || { echo "STOP $HD・$BHD が無い"; exit 1; }
run hl h0_ai1 1800 node $T/prg2_season.js $S/$HD $H/h0_ai1 --mode strict --year 2004 --seed 601 --opts "$AI1" --call 1 --dict $DICT --e1 1 --games 10
run hl h1 10800 node $T/prg2_season.js $S/$HD $H/h1 --mode strict --year 2004 --seed 601 --opts "$AI5" --call 1 --dict $DICT --e1 1
run hl p2_nocall_new 10800 node $T/prg2_season.js $S/$HD $H/p2_nocall_new --mode strict --year 2004 --seed 601 --opts "$AI5" --call 0 --e1 0
run hl p2_nocall_base 10800 node $T/prg2_season.js $S/$BHD $H/p2_nocall_base --mode strict --year 2004 --seed 601 --opts "$AI5" --call 0 --e1 0
run hl h2 10800 node $T/prg2_season.js $S/$HD $H/h2 --mode legacy --year 2004 --seed 602 --opts "$AI2" --call 1 --dict $DICT --e1 1
run hl h3 10800 node $T/prg2_season.js $S/$HD $H/h3 --mode strict --year 2007 --seed 602 --opts "$AI3b" --call 1 --dict $DICT --e1 1
run hl h4 10800 node $T/prg2_season.js $S/$HD $H/h4 --mode legacy --year 2007 --seed 601 --opts "$AI4" --call 1 --dict $DICT --e1 1
