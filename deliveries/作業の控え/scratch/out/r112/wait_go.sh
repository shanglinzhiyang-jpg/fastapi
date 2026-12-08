#!/bin/bash
# r112 の開始を待つ：r111 が終わってから始める。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
echo "==> wait R111-DONE $(date +%T)"
ok() { grep -q "R111-DONE" $S/out/r111/wait_go.out 2>/dev/null; }
for i in $(seq 1 8640); do ok && break; grep -q "WAIT_TIMEOUT" $S/out/r111/wait_go.out 2>/dev/null && { echo "WAIT_TIMEOUT r111"; exit 1; }; sleep 30; done
ok || { echo "WAIT_TIMEOUT"; exit 1; }
echo "r112 start $(date +%T)"; bash $S/out/r112/go.sh; echo "R112-DONE $(date +%T)"
