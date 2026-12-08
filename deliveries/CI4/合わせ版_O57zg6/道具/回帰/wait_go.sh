#!/bin/bash
# r126 の開始を待つ：r125 が終わってから始める（work/mk_reg116.py で作った）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
echo "==> wait R125-DONE $(date +%T)"
ok() { grep -q "R125-DONE" $S/out/r125/wait_go.out 2>/dev/null; }
for i in $(seq 1 40000); do ok && break; grep -q "WAIT_TIMEOUT" $S/out/r125/wait_go.out 2>/dev/null && { echo "WAIT_TIMEOUT r125"; exit 1; }; sleep 30; done
ok || { echo "WAIT_TIMEOUT"; exit 1; }
echo "r126 start $(date +%T)"; bash $S/out/r126/go.sh; echo "R126-DONE $(date +%T)"
