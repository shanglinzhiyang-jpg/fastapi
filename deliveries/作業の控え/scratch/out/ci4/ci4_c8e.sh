#!/bin/bash
# 2026-12-07 06:58 U-1 の計画（縦 390・360・320 で写真）に合わせて、球跡タブの配球の段の写真に縦 360 を足す（c2shot2 は 390・320 だけだった）。
# 道具・セーブ・引数は ci4_c8b.sh の c2shot2 と同じ（幅だけ 360x780）。結果は k/c2shot2_360。基準は計画のまま。優先なし（先着順）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4/k; ST=$S/out/r76/pq_state.json; Z=$S/out/dot-npb.O57zc8.html
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; }
run browser c2shot360_O57zc8 4800 node ci4_c2shot2.js $Z $ST $H/c2shot2_360 O57zc8 with "" 360x780 2 400
run browser c2shot360_O57z4 4800 node ci4_c2shot2.js $S/out/dot-npb.O57z4.html $ST $H/c2shot2_360 O57z4 without $H/c2shot2_360/O57zc8.json 360x780 2 400
echo "CI4_C8E_DONE $(date +%T)"
