#!/bin/bash
# r111 の開始を待つ：r110 が終わってから始める（ほかに CI4E5_ALL_DONE も待つ）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
echo "==> wait R110-DONE・CI4E5_ALL_DONE $(date +%T)"
ok() { grep -q "R110-DONE" $S/out/r110/wait_go.out 2>/dev/null && grep -q "CI4E5_ALL_DONE" $S/out/ci4e5/ci4e5_go.out 2>/dev/null; }
for i in $(seq 1 8640); do ok && break; grep -q "WAIT_TIMEOUT" $S/out/r110/wait_go.out 2>/dev/null && { echo "WAIT_TIMEOUT r110"; exit 1; }; sleep 30; done
ok || { echo "WAIT_TIMEOUT"; exit 1; }
echo "r111 start $(date +%T)"; bash $S/out/r111/go.sh; echo "R111-DONE $(date +%T)"
