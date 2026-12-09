#!/bin/bash
# r137 を始める（r136 はもう終わっている。work/mk_reg137.py で作った）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
grep -q "R136-DONE" $S/out/r136/wait_go.out 2>/dev/null || { echo "R136 not done"; exit 1; }
echo "r137 start $(date +%T)"; bash $S/out/r137/go.sh; echo "R137-DONE $(date +%T)"
