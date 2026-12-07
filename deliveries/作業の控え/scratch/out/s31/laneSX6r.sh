#!/bin/bash
# 2026-12-07 02:30：補いの試験 X-6（s3_x6）を道具の直し（版2：__TM_TEST）のあとでやりなおす。前の回は始まる前に止まった（log は s3_x6.notm_0209.log）。同じ引数。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; G=$S/out/s31
echo "==> s3_x6 $(date +%T)"; bash heavy.sh browser timeout 7200 node s3_x6.js ../out/dot-npb.O57z4.html ../out/r98/p61/three/s0.browser.json $G/s3_x6.json 30 legacy,shadow,physics-v1 3 > $G/s3_x6.log 2>&1; echo "EXIT s3_x6 $?"; grep -aE '^SUMMARY' $G/s3_x6.log | tail -1; echo "LANE_SX6R_DONE $(date +%T)"
