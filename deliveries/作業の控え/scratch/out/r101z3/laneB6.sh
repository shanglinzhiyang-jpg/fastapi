#!/bin/bash
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101z3
tb() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T)"; timeout $to bash heavy.sh browser "$@" > $O/$n.log 2>&1; echo "EXIT $n $?"; grep -E "^SUMMARY" $O/$n.log | tail -1; }
# s3_review_br 版3（physics-v1 の物理の版を BP4_VER に直した）で physics-v1 だけを再実行
tb review_br_p1 9000 node s3_review_br.js ../out/dot-npb.O57y.html ../out/dot-npb.O57z.html ../out/r98/p61/three/s0.browser.json $S/work/s3/g/hold.browser.json $O/review_br_p1.json physics-v1
echo LANEB6_DONE $(date +%T)
