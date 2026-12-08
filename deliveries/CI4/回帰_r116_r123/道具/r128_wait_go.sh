#!/bin/bash
# r128 の開始を待つ：r127 が終わってから始める（work/mk_reg116.py で作った）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
echo "==> wait R127-DONE $(date +%T)"
ok() { grep -q "R127-DONE" $S/out/r127/wait_go.out 2>/dev/null; }
for i in $(seq 1 40000); do ok && break; grep -q "WAIT_TIMEOUT" $S/out/r127/wait_go.out 2>/dev/null && { echo "WAIT_TIMEOUT r127"; exit 1; }; sleep 30; done
ok || { echo "WAIT_TIMEOUT"; exit 1; }
echo "r128 start $(date +%T)"; bash $S/out/r128/go.sh; echo "R128-DONE $(date +%T)"
