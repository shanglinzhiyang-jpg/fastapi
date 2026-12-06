#!/bin/bash
# G-4[shadow] の診断（判定なし）。2026-12-06 17:58。HEAVY_PRIO=1（S3 の原因調べ）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; # 復旧後のやりなおし（2026-12-06 23時）：優先の旗は使わない（先着順）
echo "==> s3_g4diag $(date +%T)"; bash heavy.sh browser timeout 2400 node s3_g4diag.js ../out/dot-npb.O57y.html ../out/dot-npb.O57z3.html ../out/r98/p61/three/s0.browser.json $S/work/s3/g/hold.browser.json /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101f/attr/s3_g4diag.json shadow,legacy > /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101f/attr/s3_g4diag.log 2>&1; echo "EXIT s3_g4diag2 $?"; echo "LANE_G4B_DONE $(date +%T)"
