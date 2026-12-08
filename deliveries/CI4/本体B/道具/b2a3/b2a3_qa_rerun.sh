#!/bin/bash
# CI4 本体B-2a-3：T11 の canvas_qa の比べ（qa_diff）が「新しい A・B 2」で exit 1 だった（列 b、14:15）ので、再現するかを確かめる回しなおし（3回）。書いた時刻はファイルの保存の時刻を見ること。
#  最初の結果（t/qa_O57zh1・t/qa_diff.txt）は消さず、判定（b2a3_judge.py の T11）も最初の結果のまま（基準はあとで変えない）。この回しなおしは報告に書く調べ。
#  最初の結果の中身：home_360x780 の測りで、ホーム画面の命令がまるごと無く、かわりに「縦画面で表示中」の表示（キャンバス 1280×720 を 360×202 に縮めた）が測られた。同じ時に撮った写真 home_360x780.png はホーム画面。
#  道具・引数・土台（B-2a-2 の qa_O57zg9）は列 b と同じ。出力は t/qa_O57zh1_rerun<k>・t/qa_diff_rerun<k>.txt。
source /home/user/fastapi/deliveries/CI4/本体B/道具/b2a3/b2a3_env.sh || exit 2
trap 'echo "B2A3_QA_RERUN_DONE $(date +%T)"' EXIT
QB=$BT/qa_$BN; [ -f $QB/report.json ] || { echo "STOP 土台の qa が無い"; exit 1; }
for k in 1 2 3; do
  run browser qa_${NAME}_rerun$k 3600 node $K/canvas_qa.js $F1 $ST $H/qa_${NAME}_rerun$k --screens home,live,catcher,card --widths 390,360,320 --orient portrait --dpr 2
  node $K/qa_diff.js $QB/report.json $H/qa_${NAME}_rerun$k/report.json > $H/qa_diff_rerun$k.txt 2>&1; echo "EXIT qa_diff_rerun$k $?"; tail -2 $H/qa_diff_rerun$k.txt | cut -c1-260
  grep -a "home_360x780" $H/qa_diff_rerun$k.txt | cut -c1-200
done
