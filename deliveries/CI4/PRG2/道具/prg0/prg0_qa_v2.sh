#!/bin/bash
# CI4 PRG2 PRG-0：P13 の canvas_qa の測りなおし（計画 §10 D10）。土台 O57zh1 と新 O57zh2a を同じ道具・同じ引数で続けて測り、qa_diff をとる。
# 1回目（列 C）の出力は名前を変えて残す（qa_diff_v1_土台の測りの誤り.txt・qa_O57zh2a_v1・qa_O57zh2a_v1.log）。測りなおしは1回だけ。
# 書いた時刻はファイルの保存の時刻を見ること。
source /home/user/fastapi/deliveries/CI4/PRG2/道具/prg0/prg0_env.sh || exit 2
trap 'echo "PRG0_QA2_DONE $(date +%T)"' EXIT
( cd $S/harness && node inputs_protect.js check ) > $H/inputs_qa2.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
[ -f $H/qa_diff.txt ] && [ ! -e $H/qa_diff_v1_土台の測りの誤り.txt ] && mv $H/qa_diff.txt $H/qa_diff_v1_土台の測りの誤り.txt
[ -d $H/qa_$NAME ] && [ ! -e $H/qa_${NAME}_v1 ] && mv $H/qa_$NAME $H/qa_${NAME}_v1
[ -f $H/qa_$NAME.log ] && [ ! -e $H/qa_${NAME}_v1.log ] && mv $H/qa_$NAME.log $H/qa_${NAME}_v1.log
run browser qa_${BN}_v2 3600 node $K/canvas_qa.js $F0 $ST $H/qa_${BN}_v2 --screens home,live,catcher,card --widths 390,360,320 --orient portrait --dpr 2
run browser qa_${NAME}_v2 3600 node $K/canvas_qa.js $F1 $ST $H/qa_${NAME}_v2 --screens home,live,catcher,card --widths 390,360,320 --orient portrait --dpr 2
printf '{"before": "%s", "after": "%s", "note": "計画 §10 D10 の測りなおし"}\n' $H/qa_${BN}_v2/report.json $H/qa_${NAME}_v2/report.json > $H/qa_pair.json
node $K/qa_diff.js $H/qa_${BN}_v2/report.json $H/qa_${NAME}_v2/report.json > $H/qa_diff.txt 2>&1; echo "EXIT qa_diff $?"; tail -3 $H/qa_diff.txt | cut -c1-260
grep -a "remeasure" $H/qa_${BN}_v2.log $H/qa_${NAME}_v2.log | cut -c1-200
