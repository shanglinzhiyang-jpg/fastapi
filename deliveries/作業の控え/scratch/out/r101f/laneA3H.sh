#!/bin/bash
# A-3 のヘッドレスの部分（足した試験。基準は計画のまま）。2026-12-06 22:38。優先なし。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness
echo "==> s3_hl_a3 $(date +%T)"; bash heavy.sh hl timeout 1800 node s3_hl_a3.js ../headless146 $S/work/s3/f_hla3 /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101f/s3_hl_a3.json > /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101f/s3_hl_a3.log 2>&1; echo "EXIT s3_hl_a3 $?"; grep -a SUMMARY /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101f/s3_hl_a3.log; echo "LANE_A3H_DONE $(date +%T)"
