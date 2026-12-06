#!/bin/bash
# 修正版 S3 版2：試験の道具を直した版（G-3・G-7 の注入の位置と対照・G-6 のくりかえし・開幕を待つ日の st）でブラウザの審査をやりなおす
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101z3
tb() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T)"; timeout $to bash heavy.sh browser "$@" > $O/$n.log 2>&1; echo "EXIT $n $?"; grep -E "^SUMMARY" $O/$n.log | tail -1; }
tb review_br 9000 node s3_review_br.js ../out/dot-npb.O57y.html ../out/dot-npb.O57z.html ../out/r98/p61/three/s0.browser.json $S/work/s3/g/hold.browser.json $O/review_br.json legacy,shadow,physics-v1
echo LANEB3_DONE $(date +%T)
