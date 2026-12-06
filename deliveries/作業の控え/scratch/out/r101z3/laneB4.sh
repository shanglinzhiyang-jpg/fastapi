#!/bin/bash
# B-6 の測り方を直した s3_b30 版2（一時記憶を同じ項目で比べる）。2026-12-06 15:40
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101z3
tb() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T)"; timeout $to bash heavy.sh browser "$@" > $O/$n.log 2>&1; echo "EXIT $n $?"; grep -E "^SUMMARY" $O/$n.log | tail -1; }
tb s3_b30v2 7200 node s3_b30.js ../out/dot-npb.O57x.html ../out/dot-npb.O57z.html ../out/r98/p61/three/s0.browser.json $O/s3_b30v2.json 30
echo LANEB4_DONE $(date +%T)
