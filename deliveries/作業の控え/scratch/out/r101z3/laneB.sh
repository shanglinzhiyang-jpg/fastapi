#!/bin/bash
# 修正版 S3 版2（O57z）のブラウザの試験。すべて heavy.sh browser を通す（同時に2つまで・メモリの見積もりの合計）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101z3
tb() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T)"; timeout $to bash heavy.sh browser "$@" > $O/$n.log 2>&1; echo "EXIT $n $?"; grep -E "^SUMMARY" $O/$n.log | tail -1; }
while [ ! -s $S/work/s3/g/hold.browser.json ]; do sleep 15; done
tb review_br 7200 node s3_review_br.js ../out/dot-npb.O57y.html ../out/dot-npb.O57z.html ../out/r98/p61/three/s0.browser.json $S/work/s3/g/hold.browser.json $O/review_br.json legacy,shadow,physics-v1
tb s3_browser 10800 node s3_browser.js ../out/dot-npb.O57x.html ../out/dot-npb.O57z.html ../out/r98/p61/three/s0.browser.json $O/s3_browser.json legacy,shadow,physics-v1 8
echo LANEB_DONE $(date +%T)
