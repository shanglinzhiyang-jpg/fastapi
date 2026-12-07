#!/bin/bash
# CI4 第1段 U-1 の残り（2026-12-07 04:34）：計画の U-1 は「新しい画面と変えた画面を縦 390・360・320 で写真、canvas_qa」「canvas_qa の新しい A・B が 0」。
# ci4_ui.js（g/ui.json）は分析タブの5つの欄（DOM）だけを測った。変えた Canvas の画面（生中継の球跡タブ＝C2、canvas_qa の live_trk）の写真と canvas_qa はまだ。
# 出す版 O57zc4 と、CI4 を抜いた O57z4 で canvas_qa（live・catcher・card、縦 390・360・320、dpr 2）を回し、qa_diff で新しい A・B を数える。基準は計画のまま。優先なし（先着順）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; G=$S/out/ci4/g; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts; ST=$S/out/r76/pq_state.json
node inputs_protect.js check > $G/inputs_u1qa.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $G/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; }
run browser qa_O57z4 3600 node $K/canvas_qa.js $S/out/dot-npb.O57z4.html $ST $G/qa_O57z4 --screens live,catcher,card --widths 390,360,320 --orient portrait --dpr 2
run browser qa_O57zc4 3600 node $K/canvas_qa.js $S/out/dot-npb.O57zc4.html $ST $G/qa_O57zc4 --screens live,catcher,card --widths 390,360,320 --orient portrait --dpr 2
node $K/qa_diff.js $G/qa_O57z4/report.json $G/qa_O57zc4/report.json > $G/qa_diff.log 2>&1; echo "EXIT qa_diff $?"; tail -5 $G/qa_diff.log
echo "CI4_U1QA_DONE $(date +%T)"
