#!/bin/bash
# CI4 本体B-2a（O57zg8）：ブラウザの列（計画 §4 の T2 の state_hash・T11 の (a)〜(d)・canvas_qa）。重い物は heavy.sh を通す（HEAVY_PRIO=1、種類 browser）。
# state_hash の土台の側は、合わせ版の列（zg7：out/m7/t/sh_O57zg7_d1・d0.log）か納品105 の列（zg6：out/m6/t/sh_O57zg6_d*.log）の出力（同じ入力 pq_state・6日）を使う。無ければ回す。
# canvas_qa は土台と B-2a の両方を同じ画面・同じ幅で回し、qa_diff で新しい A・B を数える（設定の窓は canvas_qa の画面に無いので、写真〔b2a_ui.js の t11a_*〕と審査で見る）。
# 書いた時刻はファイルの保存の時刻を見ること。使い方：B2A_BASE=zg7 bash b2a_lane_b.sh > $S/out/ci4b2a/lane_b.out 2>&1（写しを回す。b2a_chain.sh が回す）
source /home/user/fastapi/deliveries/CI4/本体B/道具/b2a/下書き/b2a_env.sh || exit 2
trap 'echo "B2A_LANE_B_DONE $(date +%T)"' EXIT
( cd $S/harness && node inputs_protect.js check ) > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
[ -f $F1 ] && [ -f $F0 ] || { echo "STOP HTML が無い（$F0・$F1）"; exit 1; }
# T2：state_hash（6日、描く d1・描かない d0）
for d in 1 0; do run browser sh_${NAME}_d$d 2400 node state_hash.js $F1 $ST 6 $d
  if [ -f $BT/sh_${BN}_d$d.log ] && grep -q '"hash"' $BT/sh_${BN}_d$d.log; then cp $BT/sh_${BN}_d$d.log $H/; echo "REUSE sh_${BN}_d$d（$BT）"; else run browser sh_${BN}_d$d 2400 node state_hash.js $F0 $ST 6 $d; fi; done
python3 -I $D/b2a_compose.py state $H $BN $H $NAME $H/t2_state.json
# T11(a)：canvas_qa（土台・B-2a、縦 390・360・320）→ qa_diff
for V in $BN $NAME; do run browser qa_$V 3600 node $K/canvas_qa.js $S/out/dot-npb.$V.html $ST $H/qa_$V --screens home,live,catcher,card --widths 390,360,320 --orient portrait --dpr 2; done
node $K/qa_diff.js $H/qa_$BN/report.json $H/qa_$NAME/report.json > $H/qa_diff.txt 2>&1; echo "EXIT qa_diff $?"; tail -3 $H/qa_diff.txt | cut -c1-260
# T11(a)〜(d)：設定の項目と窓・描く／描かない・ヘッドレスとの一致・生中継（おまかせ・配球サインのボタン）・分析の欄（写真）
mkdir -p $H/t11
run browser t11_ui 7200 node $D/b2a_ui.js $F1 $S/$HD $ST $H/t11 $H/t11_ui.json --base-html $F0 --base-hd $S/$BHD
python3 -I $D/b2a_compose.py t11 $H/t11_ui.json $H/qa_diff.txt $H/t11_browser.json
