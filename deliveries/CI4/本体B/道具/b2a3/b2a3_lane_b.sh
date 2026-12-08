#!/bin/bash
# CI4 本体B-2a-3（O57zh1）：ブラウザの列（計画 §2 の T2 の state_hash・T11・canvas_qa・T17 の (d)）。重い物は heavy.sh を通す（HEAVY_PRIO=1、種類 browser）。
# state_hash と canvas_qa の土台の側は、B-2a-2 の列（$S/out/ci4b2a2/t の sh_O57zg9_d*.log・qa_O57zg9）の出力（同じ道具・同じ入力）を使う。無ければ回す。書いた時刻はファイルの保存の時刻を見ること。
# 使い方：bash b2a3_lane_b.sh > $S/out/ci4b2a3/lane_b.out 2>&1（$S/work/ci4b2a3 に写して回す）
source /home/user/fastapi/deliveries/CI4/本体B/道具/b2a3/b2a3_env.sh || exit 2
trap 'echo "B2A3_LANE_B_DONE $(date +%T)"' EXIT
( cd $S/harness && node inputs_protect.js check ) > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
[ -f $F1 ] && [ -f $F0 ] || { echo "STOP HTML が無い（$F0・$F1）"; exit 1; }
for d in 1 0; do run browser sh_${NAME}_d$d 2400 node state_hash.js $F1 $ST 6 $d
  if [ -f $BT/sh_${BN}_d$d.log ] && grep -q '"hash"' $BT/sh_${BN}_d$d.log; then cp $BT/sh_${BN}_d$d.log $H/; echo "REUSE sh_${BN}_d$d（$BT）"; else run browser sh_${BN}_d$d 2400 node state_hash.js $F0 $ST 6 $d; fi; done
python3 -I $D/b2a_compose.py state $H $BN $H $NAME $H/t2_state.json
if [ -f $BT/qa_$BN/report.json ]; then QB=$BT/qa_$BN; echo "REUSE qa_$BN（$BT）"; else run browser qa_$BN 3600 node $K/canvas_qa.js $F0 $ST $H/qa_$BN --screens home,live,catcher,card --widths 390,360,320 --orient portrait --dpr 2; QB=$H/qa_$BN; fi
run browser qa_$NAME 3600 node $K/canvas_qa.js $F1 $ST $H/qa_$NAME --screens home,live,catcher,card --widths 390,360,320 --orient portrait --dpr 2
node $K/qa_diff.js $QB/report.json $H/qa_$NAME/report.json > $H/qa_diff.txt 2>&1; echo "EXIT qa_diff $?"; tail -3 $H/qa_diff.txt | cut -c1-260
mkdir -p $H/t11
run browser t11_ui 7200 node $D3/b2a3_ui.js $F1 $S/$HD $ST $H/t11 $H/t11_ui.json --base-html $F0 --base-hd $S/$BHD
python3 -I $D3/b2a3_compose.py t11 $H/t11_ui.json $H/qa_diff.txt $H/t11_browser.json
run browser t17_ui 1800 node $D2/b2a2_rollback_ui.js $F1 $ST $H/t17_ui.json
