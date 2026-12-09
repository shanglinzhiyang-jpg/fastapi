#!/bin/bash
# CI4 PRG2 PRG-2（prg1_lane_c.sh の写し。計画 §10 D22）：列 C（ブラウザ）：P2 の state_hash（6日、描く・描かない。土台 O57zh2a の記録は PRG-0 の列 C の物を使う）・P13 の canvas_qa（PRG-0 の測りなおしの版2と同じ道具・引数。
#  PRG-2：canvas_qa の土台は PRG-1 の列 C の qa_O57zh3b、state_hash の土台は PRG-1 の列 C の sh_O57zh3b_d*。以下は prg1_lane_c.sh の説明（土台は PRG-0 の qa_O57zh2a_v2）・P2／P9／P11／P13／D5 のブラウザの試験（prg1_ui.js）・P10 のブラウザの保存・再開（PRG-0 の prg0_save_ui.js）。Chromium は heavy.sh の browser で1つずつ。
# 書いた時刻はファイルの保存の時刻を見ること。
source /home/user/fastapi/deliveries/CI4/PRG2/道具/prg2f/prg2_env.sh   # D46：prg2f の値（O57zh4h） || exit 2
trap 'echo "PRG2_LANE_C_DONE $(date +%T)"' EXIT
( cd $S/harness && node inputs_protect.js check ) > $H/inputs_c.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
[ -f $F1 ] && [ -f $F0 ] || { echo "STOP HTML が無い（$F0・$F1）"; exit 1; }
for d in 1 0; do run browser sh_${NAME}_d$d 2400 node state_hash.js $F1 $ST 6 $d
  if [ -f $BT/sh_${BN}_d$d.log ] && grep -q '"hash"' $BT/sh_${BN}_d$d.log; then cp -p $BT/sh_${BN}_d$d.log $H/; echo "REUSE sh_${BN}_d$d（$BT）"; else run browser sh_${BN}_d$d 2400 node state_hash.js $F0 $ST 6 $d; fi; done
python3 -I $D/b2a_compose.py state $H $BN $H $NAME $H/t2_state.json
QB=$BT/qa_${BN}; [ -f $QB/report.json ] && echo "REUSE qa_${BN}（$BT。PRG-1 の列 C）" || { run browser qa_${BN} 3600 node $K/canvas_qa.js $F0 $ST $H/qa_${BN} --screens home,live,catcher,card --widths 390,360,320 --orient portrait --dpr 2; QB=$H/qa_${BN}; }
run browser qa_$NAME 3600 node $K/canvas_qa.js $F1 $ST $H/qa_$NAME --screens home,live,catcher,card --widths 390,360,320 --orient portrait --dpr 2
printf '{"before": "%s", "after": "%s", "note": "PRG-2。土台は PRG-1 の canvas_qa（同じ道具・同じ引数）"}\n' $QB/report.json $H/qa_$NAME/report.json > $H/qa_pair.json
node $K/qa_diff.js $QB/report.json $H/qa_$NAME/report.json > $H/qa_diff.txt 2>&1; echo "EXIT qa_diff $?"; tail -3 $H/qa_diff.txt | cut -c1-260
mkdir -p $H/ui; run browser ui 7200 node $T/prg2_ui.js $F1 $S/$HD $ST $H/ui $H/ui.json --livems 900000
mkdir -p $H/save_ui; run browser save_ui 3600 node $T0/prg0_save_ui.js $F1 $ST $H/save_ui $H/save_ui.json
