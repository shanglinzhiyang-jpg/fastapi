#!/bin/bash
# p7_a2 P7-EQ-phys の診断（判定なし）。2026-12-06 22:38。優先なし（CI4・S1 の待ちを先にする）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness
echo "==> p7_eqfx $(date +%T)"; bash heavy.sh hl timeout 1800 node p7_eqfx.js ../headless146 ../headless141 /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101f/attr/p7_eqfx.json > /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101f/attr/p7_eqfx.log 2>&1; echo "EXIT p7_eqfx $?"; echo "LANE_EQ_DONE $(date +%T)"
