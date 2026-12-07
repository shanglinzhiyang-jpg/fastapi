#!/bin/bash
# CI4 第1段 U-1・U-2 の写真の追加（2026-12-07 05:16）：canvas_qa の live_trk には C2 の段が出ていなかった（CI4 あり・なしで写真が同じ）。
# ci4_c2shot.js で、こちらが守っていて次の球の要求が決まった場面の球跡タブを、O57zc4（あり）と O57z4（なし）で同じ乱数で写す。合否なし（写真と描いた文字の記録）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; G=$S/out/ci4/g; ST=$S/out/r76/pq_state.json
node inputs_protect.js check > $G/inputs_c2shot.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $G/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; }
run browser c2shot_O57zc4 2400 node ci4_c2shot.js $S/out/dot-npb.O57zc4.html $ST $G/c2shot O57zc4
run browser c2shot_O57z4 2400 node ci4_c2shot.js $S/out/dot-npb.O57z4.html $ST $G/c2shot O57z4
echo "CI4_C2SHOT_DONE $(date +%T)"
