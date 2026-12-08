#!/bin/bash
# r113 の開始を待つ：r112 が終わってから始める。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
echo "==> wait R112-DONE $(date +%T)"
ok() { grep -q "R112-DONE" $S/out/r112/wait_go.out 2>/dev/null; }
for i in $(seq 1 8640); do ok && break; grep -q "WAIT_TIMEOUT" $S/out/r112/wait_go.out 2>/dev/null && { echo "WAIT_TIMEOUT r112"; exit 1; }; sleep 30; done
ok || { echo "WAIT_TIMEOUT"; exit 1; }
echo "r113 start $(date +%T)"; bash $S/out/r113/go.sh; echo "R113-DONE $(date +%T)"
