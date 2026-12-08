#!/bin/bash
# CI4 第2段.2a の列をまとめて始める。機械が空いた時間の測定（第1段.3・第2段.1 の P-1 の測りなおし ci4e_p1）が終わってから（r107 と同じ待ち方）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/out/ci4e2
echo "==> wait CI4E_P1_DONE $(date +%T)"
for i in $(seq 1 1440); do grep -q "CI4E_P1_DONE" $S/out/ci4e/ci4e_p1.out 2>/dev/null && break; sleep 30; done
grep -q "CI4E_P1_DONE" $S/out/ci4e/ci4e_p1.out 2>/dev/null || { echo "WAIT_TIMEOUT"; exit 1; }
echo "ci4e2 start $(date +%T)"
bash ci4e2_a.sh > ci4e2_a.out 2>&1 & bash ci4e2_s.sh > ci4e2_s.out 2>&1 & sleep 20; bash ci4e2_b.sh > ci4e2_b.out 2>&1 & bash ci4e2_c.sh > ci4e2_c.out 2>&1 & wait
echo "CI4E2_ALL_DONE $(date +%T)"
