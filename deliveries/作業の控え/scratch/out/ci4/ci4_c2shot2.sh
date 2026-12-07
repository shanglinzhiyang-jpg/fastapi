#!/bin/bash
# CI4 第1段 U-1・U-2 の写真 版2（2026-12-07 05:24）：版1の場面は要求・最初のサイン・合意が同じ球で、取りちがえを写真で見分けられなかった。
# ci4_c2shot2.js で場面 A・B（要求と最初のサインがちがう／首振り／捕手以外のサイン）・C（直前の球の記録から描く段）を O57zc4（あり）で探して写し、O57z4（なし）は同じ球の番号で写す。合否なし。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; G=$S/out/ci4/g; ST=$S/out/r76/pq_state.json; O=$G/c2shot2
node inputs_protect.js check > $G/inputs_c2shot2.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $G/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; }
run browser c2shot2_O57zc4 3000 node ci4_c2shot2.js $S/out/dot-npb.O57zc4.html $ST $O O57zc4 with
run browser c2shot2_O57z4 3000 node ci4_c2shot2.js $S/out/dot-npb.O57z4.html $ST $O O57z4 without $O/O57zc4.json
echo "CI4_C2SHOT2_DONE $(date +%T)"
