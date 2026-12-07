#!/bin/bash
# CI4 第1段 K-4 の版3（2026-12-07 04:32）。版2（ci4_k34.js k4、k4_152c と k4_146）は getPitchLog が両方の版で NO_LOG になり不合格（道具の判定。ほかの8つの命令は同じ）。
# 原因はヘッドレスに一球ログの保存先が無いこと（過去の試合の一球ログはセーブに入らない）。道具だけを直した版3（harness/ci4_k4v3.js）で、
# シーズンのはじめのセーブから試合を3つ進め、その最後の2試合の一球ログを含めて比べる。基準は計画の K-4 のまま。版2の不合格は消さずに報告に書く。
# 出す版 headless152d（CI4 あり）と headless147（なし）、legacy・shadow・physics-v1。優先なし（先着順）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; G=$S/out/ci4/g; SV=../out/r98/p61/three/s0.browser.json
node inputs_protect.js check > $G/inputs_k4v3.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $G/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; }
L=""; for M in legacy shadow physics-v1; do for HD in headless152d headless147; do run hl k4v3_${M}_$HD 2400 node ci4_k4v3.js run ../$HD $SV $M $G/k4v3_${M}_$HD.json 3; done; L="$L $G/k4v3_${M}_headless152d.json $G/k4v3_${M}_headless147.json"; done
node ci4_k4v3.js cmp $G/k4v3.json $L > $G/k4v3_cmp.log 2>&1; echo "EXIT k4v3cmp $?"; grep SUMMARY $G/k4v3_cmp.log
echo "CI4_K4V3_DONE $(date +%T)"
