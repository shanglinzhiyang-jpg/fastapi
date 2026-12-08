#!/bin/bash
# r115 の開始を待つ：r114 が終わってから始める（本体A-3 の重い試験の列の終わり CI4A3_A_DONE も待つ。r110 がすでに待つが、念のため）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
echo "==> wait R114-DONE・CI4A3_A_DONE $(date +%T)"
ok() { grep -q "R114-DONE" $S/out/r114/wait_go.out 2>/dev/null && grep -q "CI4A3_A_DONE" $S/out/ci4a3/ci4a3_a.out 2>/dev/null; }
for i in $(seq 1 11520); do ok && break; grep -q "WAIT_TIMEOUT" $S/out/r114/wait_go.out 2>/dev/null && { echo "WAIT_TIMEOUT r114"; exit 1; }; sleep 30; done
ok || { echo "WAIT_TIMEOUT"; exit 1; }
echo "r115 start $(date +%T)"; bash $S/out/r115/go.sh; echo "R115-DONE $(date +%T)"
