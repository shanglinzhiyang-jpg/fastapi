#!/bin/bash
# 2026-12-07 03:40：X-6 の診断（合否なし。X-6 の基準・判定は変えない）。O57z4。1日の写しの大きさと、同じページで あり／なし を1日ずつ交互にしたときの最大の上がり方。優先なし（先着順）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; G=$S/out/s31; cd $S/harness
echo "==> s3_x6diag $(date +%T)"; bash heavy.sh browser timeout 5400 node s3_x6diag.js ../out/dot-npb.O57z4.html ../out/r98/p61/three/s0.browser.json $G/s3_x6diag.json 12 legacy,shadow,physics-v1 > $G/s3_x6diag.log 2>&1; echo "EXIT s3_x6diag $?"; grep SUMMARY $G/s3_x6diag.log
echo "LANE_X6D_DONE $(date +%T)"
