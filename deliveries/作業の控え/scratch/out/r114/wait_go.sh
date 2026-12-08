#!/bin/bash
# r114 の開始を待つ：r113 が終わってから始める（ほかに CI4H1_C_DONE も待つ）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
echo "==> wait R113-DONE・CI4H1_C_DONE $(date +%T)"
ok() { grep -q "R113-DONE" $S/out/r113/wait_go.out 2>/dev/null && grep -q "CI4H1_C_DONE" $S/out/ci4h1/ci4h1_c.out 2>/dev/null; }
for i in $(seq 1 8640); do ok && break; grep -q "WAIT_TIMEOUT" $S/out/r113/wait_go.out 2>/dev/null && { echo "WAIT_TIMEOUT r113"; exit 1; }; sleep 30; done
ok || { echo "WAIT_TIMEOUT"; exit 1; }
echo "r114 start $(date +%T)"; bash $S/out/r114/go.sh; echo "R114-DONE $(date +%T)"
