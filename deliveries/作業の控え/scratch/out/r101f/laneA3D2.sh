#!/bin/bash
# 2026-12-07 01:40：A-3h の診断（判定なし）の版2：不合格の6つのうち残りの2つ（physics-v9→shadow・版 bp-9.9→physics-v1）も含めて6つ全部を見る。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness
echo "==> s3_a3hdiag2 $(date +%T)"; A3H_ALL=1 bash heavy.sh hl timeout 1800 node s3_a3hdiag.js ../headless146 $S/work/s3/f_hla3 $S/out/r101f/attr/s3_a3hdiag2.json > $S/out/r101f/attr/s3_a3hdiag2.log 2>&1; echo "EXIT s3_a3hdiag2 $?"; echo "LANE_A3D2_DONE $(date +%T)"
