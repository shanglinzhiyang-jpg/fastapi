#!/bin/bash
# 復旧後（23:02）：review_br のやりなおし。22:59 に r99・r100 のヘッドレス（heavy.sh を通っていなかった）でメモリが足りなくなり、Chromium が殺された（EXIT 1。review_br.oom_2300.log）。同じ引数で。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness
F=$S/out/r101f; H=../out/dot-npb.O57z3.html; PH=../out/r98/p61/three/s0.browser.json; HOLD=$S/work/s3/g/hold.browser.json
echo "==> review_br $(date +%T)"; bash heavy.sh browser timeout 10800 node s3_review_br.js ../out/dot-npb.O57y.html $H $PH $HOLD $F/review_br.json legacy,shadow,physics-v1 > $F/review_br.log 2>&1; echo "EXIT review_br $?"; grep -aE '^SUMMARY' $F/review_br.log | tail -1
echo "LANE_FB2R_DONE $(date +%T)"
