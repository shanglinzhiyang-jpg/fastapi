#!/bin/bash
# A-1x「プロ野球を開く（残りの日あり）」の診断（判定なし）。版1 18:55、版2 22:38（物理の窓を閉じたあとも記録）。HEAVY_PRIO=1。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; # 復旧後のやりなおし（2026-12-06 23時）：優先の旗は使わない（先着順）
echo "==> s3_a1xdiag $(date +%T)"; bash heavy.sh browser timeout 1800 node s3_a1xdiag.js ../out/dot-npb.O57x.html ../out/dot-npb.O57z3.html ../out/r98/p61/three/s0.browser.json /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101f/attr/s3_a1xdiag2.json > /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101f/attr/s3_a1xdiag2.log 2>&1; echo "EXIT s3_a1xdiag2 $?"; echo "LANE_A1X_DONE $(date +%T)"
