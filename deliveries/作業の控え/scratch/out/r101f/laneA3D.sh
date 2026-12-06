#!/bin/bash
# 2026-12-06 23:45：A-3h の診断（判定なし）。前の起動（背景の仕事、23:11）は heavy.sh の順番待ちの間に背景の時間の上限で止められた（始まる前。log は attr/s3_a3hdiag.killed_wait.log）。setsid で起こしなおす。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness
echo "==> s3_a3hdiag $(date +%T)"; bash heavy.sh hl timeout 1200 node s3_a3hdiag.js ../headless146 $S/work/s3/f_hla3 $S/out/r101f/attr/s3_a3hdiag.json > $S/out/r101f/attr/s3_a3hdiag.log 2>&1; echo "EXIT s3_a3hdiag $?"; echo "LANE_A3D_DONE $(date +%T)"
