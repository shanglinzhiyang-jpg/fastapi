#!/bin/bash
# E-2[shadow] の診断（判定なし）。2026-12-06 18:28。HEAVY_PRIO=1（S3 の原因調べ）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; export HEAVY_PRIO=1
echo "==> s3_e2diag $(date +%T)"; bash heavy.sh browser timeout 5400 node s3_e2diag.js ../out/dot-npb.O57x.html ../out/dot-npb.O57z3.html ../out/r98/p61/three/s0.browser.json /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101f/attr/s3_e2diag.json 30 shadow > /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101f/attr/s3_e2diag.log 2>&1; echo "EXIT s3_e2diag $?"; grep -a HEAP2 /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101f/attr/s3_e2diag.log; echo "LANE_E2_DONE $(date +%T)"
