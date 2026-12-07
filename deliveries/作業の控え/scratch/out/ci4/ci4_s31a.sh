#!/bin/bash
# CI4 第1段：S3.1 を採ったので（2026-12-07 03:30 に判断、S3 の報告 7.5）、納品する版を O57zc4・headless152d（O57z4＋CI4。CI4 のモジュールは O57zc3 と同じ）にした。
# 計画 §2 の9「S3 などの修正版が変わったら、その上で作りなおす」・§4「K-1〜K-3 は相対なので、どの版でも成り立つが、納品する版でやりなおす」。
# ci4_final.sh（O57zc3）の残り（k4_146 のあとの k3・ui・K-1）をこの台本（ヘッドレスの列）と ci4_s31b.sh（ブラウザの列）に置きかえた。
# k4_152c・k4_146 は K-4（計画で作りなおしの対象でない）なのでそのまま使う。K-6 の same_hl も新しい版で回す（その版の回帰）。基準は計画のまま。優先なし（先着順）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/ci4/f; G=$S/out/ci4/g; SV=../work/ci4/in/real_2004_G_O57wa.json
node inputs_protect.js check > $G/inputs_a.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $G/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -aE '^SUMMARY|SAME-ALL' $G/$n.log | tail -1; }
# ci4_final.sh が列に入れた k4_146（pid は起こすときに渡す）が終わるのを待ってから、次を列に入れる（前と同じ順番）
P=${K4PID:-0}; while [ "$P" != 0 ] && kill -0 $P 2>/dev/null; do sleep 30; done; echo "k4_146 終わり $(date +%T)"; grep -aE '^SUMMARY' $O/k4_146.log | tail -1
run hl k3 3600 node ci4_k34.js k3 ../headless152d $SV $G/k3.json
node ci4_k34.js cmp $G/k34.json $O/k4_152c.json $O/k4_146.json $G/k3.json > $G/k34_cmp.log 2>&1; echo "EXIT k34cmp $?"; grep SUMMARY $G/k34_cmp.log
# K-1：3モード × 1シーズン（種 31）。CI4 あり headless152d・なし headless147
L=""; for M in legacy shadow physics-v1; do for HD in headless152d headless147; do run hl k1_${M}_$HD 5400 node ci4_k1.js one ../$HD $M $G/k1_${M}_$HD.json; done; L="$L $G/k1_${M}_headless152d.json $G/k1_${M}_headless147.json"; done
node ci4_k1.js cmp $G/k1.json $L > $G/k1_cmp.log 2>&1; echo "EXIT k1cmp $?"; grep SUMMARY $G/k1_cmp.log
run hl k6_same_hl 5400 node /home/user/fastapi/.claude/skills/dot-npb-design/scripts/same_hl.js ../headless152d ../headless147
echo "CI4_S31A_DONE $(date +%T)"
