#!/bin/bash
# CI4 PRG2 PRG-0：列 A3（計画 §10 D14）。h3・h8 の回しなおし（組 AI3b＝打者 1・投手 2・捕手の対抗策 2。1回目の AI3 は counterLead 1 で理由 0）。
# 列 A・A2 が終わる（PRG0_LANE_A_DONE・PRG0_LANE_A2_DONE）のを待ち、1回目の出力を h3_v1_AI3_理由0.*・h8_v1_AI3_理由0.* に名前を変えて残してから回す。
# 書いた時刻はファイルの保存の時刻を見ること。
source /home/user/fastapi/deliveries/CI4/PRG2/道具/prg0/prg0_env.sh || exit 2
trap 'echo "PRG0_LANE_A3_DONE $(date +%T)"' EXIT
AI3B='{"batterBrain":1,"pitcherBrain":2,"counterLead":2,"pitchEngine":1}'
O=$S/out/prg2/prg0; t0=$(date +%s)
until grep -q PRG0_LANE_A_DONE $O/lane_a.out 2>/dev/null && grep -q PRG0_LANE_A2_DONE $O/lane_a2.out 2>/dev/null; do
  [ $(( $(date +%s) - t0 )) -ge 43200 ] && { echo "STOP 列 A・A2 が 12 時間で終わらない"; exit 1; }; sleep 30; done
echo "PRG0_A3_START $(date +%T)"
for h in h3 h8; do for x in json games.jsonl.gz log; do
  [ -e $H/$h.$x ] || { echo "STOP $H/$h.$x が無い"; exit 1; }
  [ -e $H/${h}_v1_AI3_理由0.$x ] && { echo "STOP ${h}_v1 がもうある"; exit 1; }
  mv $H/$h.$x $H/${h}_v1_AI3_理由0.$x || exit 1; done; done
( cd $S/harness && node inputs_protect.js check ) > $H/inputs_a3.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run hl h3 10800 node $T/prg0_season.js $S/$HD $H/h3 --mode strict --year 2007 --seed 602 --opts "$AI3B" --call 1
run hl h8 10800 node $T/prg0_season.js $S/$HD $H/h8 --mode legacy --year 2013 --seed 601 --opts "$AI3B" --call 1
