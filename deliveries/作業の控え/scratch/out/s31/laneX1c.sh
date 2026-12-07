#!/bin/bash
# X-1 版3（窓の本文 lines も読む。基準は同じ）。O57z4（X の版）と O57z3（S3 の最終版）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; G=$S/out/s31
cd $S/harness
for B in O57z4 O57z3; do
  HEAVY_PRIO=1 bash heavy.sh browser timeout 1800 node s3_x1c.js ../out/dot-npb.$B.html ../out/r98/p61/three/s0.browser.json $G/s3_x1c_$B.json ../out/r101f/s3_browser.json legacy X1 > $G/s3_x1c_$B.log 2>&1; echo "EXIT s3_x1c_$B $?" >> $G/s3_x1c_$B.log
done
echo "LANE_X1C_DONE $(date +%T)"
