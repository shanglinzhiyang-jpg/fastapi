#!/bin/bash
# r110 の開始を待つ：r109（O57ze3）と、2.2b-2 の列（ci4e4）が終わってから始める。（直し 2026-12-07〔時刻はファイルの保存の時刻〕：本体A-2 の時間の列 out/ci4a2/ci4a2_c.sh の終わり CI4A2_C_DONE も待つ。空いた機械で測るため。前の待ち合わせはその前に止めた。wait_go.out に書いた）書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
echo "==> wait R109-DONE・CI4E4_ALL_DONE・CI4A2_C_DONE $(date +%T)"
ok() { grep -q "R109-DONE" $S/out/r109/wait_go.out 2>/dev/null && grep -q "CI4E4_ALL_DONE" $S/out/ci4e4/ci4e4_go.out 2>/dev/null && grep -q "CI4A2_C_DONE" $S/out/ci4a2/ci4a2_c.out 2>/dev/null; }
for i in $(seq 1 5760); do ok && break; grep -q "WAIT_TIMEOUT" $S/out/r109/wait_go.out 2>/dev/null && { echo "WAIT_TIMEOUT r109"; exit 1; }; sleep 30; done
ok || { echo "WAIT_TIMEOUT"; exit 1; }
echo "r110 start $(date +%T)"; bash $S/out/r110/go.sh; echo "R110-DONE $(date +%T)"
