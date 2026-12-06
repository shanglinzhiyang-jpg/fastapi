#!/bin/bash
# S3 の補いの試験（計画 7.7、commit a074d5a のあとに書いた道具）。O57z4・headless147。2026-12-06 22:41。優先なし（先着順）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; G=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/s31; cd $S/harness
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $G/$n.log 2>&1; echo "EXIT $n $?"; grep -aE "SUMMARY" $G/$n.log | tail -1; }
# 復旧後：s3_x は r101f の s3_browser.json を読むので、それが終わるまで待つ
until grep -q "^EXIT s3_browser" $S/out/r101f/laneFB1.out 2>/dev/null; do sleep 60; done
run browser s3_x 5400 node s3_x.js ../out/dot-npb.O57z4.html ../out/r98/p61/three/s0.browser.json $G/s3_x.json ../out/r101f/s3_browser.json
run browser s3_x6 7200 node s3_x6.js ../out/dot-npb.O57z4.html ../out/r98/p61/three/s0.browser.json $G/s3_x6.json 30 legacy,shadow,physics-v1 3
run hl s3_e3sh 3600 node s3_e3.js ../headless147 ../headless142 $G/s3_e3_shadow.json 5 30 shadow
echo "LANE_SX_DONE $(date +%T)"
