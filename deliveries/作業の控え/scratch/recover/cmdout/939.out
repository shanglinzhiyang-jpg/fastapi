#!/bin/bash
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101z3
tb() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T)"; timeout $to bash heavy.sh browser "$@" > $O/$n.log 2>&1; echo "EXIT $n $?"; grep -E "^SUMMARY" $O/$n.log | tail -1; }
tb s3_b30 7200 node s3_b30.js ../out/dot-npb.O57x.html ../out/dot-npb.O57z.html ../out/r98/p61/three/s0.browser.json $O/s3_b30.json 30
tb mode_restore_before 5400 node mode_restore.js ../headless141 ../out/dot-npb.O57w.html $S/work/s3/z_mrb $O/mode_restore_before.json 41 before
tb s3_shots 2400 node s3_shots.js ../out/dot-npb.O57z.html ../out/r98/p61/three/s0.browser.json $O/shots $O/s3_shots.json
echo LANEB2_DONE $(date +%T)
