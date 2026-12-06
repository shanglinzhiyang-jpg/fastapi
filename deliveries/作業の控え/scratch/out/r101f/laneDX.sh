#!/bin/bash
# 2026-12-06 17:30：S3 の診断 s3_bp4rec（物理の反映の失敗の記録の置き場所。判定しない）を最終版 O57z3 で。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness
# 復旧後のやりなおし（2026-12-06 23時）：優先の旗は使わない（先着順）
F=$S/out/r101f/attr
echo "==> s3_bp4rec $(date +%T)"; bash heavy.sh browser timeout 1800 node s3_bp4rec.js ../out/dot-npb.O57z3.html ../out/r98/p61/three/s0.browser.json $F/s3_bp4rec.json > $F/s3_bp4rec.log 2>&1; echo "EXIT s3_bp4rec $?"
echo "LANE_DX_DONE $(date +%T)"
