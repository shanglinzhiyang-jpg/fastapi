#!/bin/bash
# B-4「一時記憶」の診断（判定なし）。2026-12-06 22:38。HEAVY_PRIO=1（S3 の原因調べ）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; export HEAVY_PRIO=1
echo "==> s3_b4diag $(date +%T)"; bash heavy.sh browser timeout 3000 node s3_b4diag.js ../out/dot-npb.O57x.html ../out/dot-npb.O57z3.html ../out/r98/p61/three/s0.browser.json /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101f/attr/s3_b4diag.json legacy,shadow,physics-v1 - - /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101f/s3_browser.json > /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101f/attr/s3_b4diag.log 2>&1; echo "EXIT s3_b4diag $?"; echo "LANE_B4_DONE $(date +%T)"
