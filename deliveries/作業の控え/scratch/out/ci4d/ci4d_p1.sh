#!/bin/bash
# CI4 第1段.3：ci4_ui の P-1（分析タブの欄を開く時間）のやりなおし。列 b の ui（12:09〜12:19）は、r106 の重い試験と同時に動き、P-1 が不合格（1回目 650 ms・描きなおし 167 ms）。
#   ほかの重い試験がすべて止まり、D-T8（ci4e_t8.sh）の測りも終わってから、同じ道具・同じ入力・同じ基準で O57zd4 と O57zd3（比べる用）を1回ずつ回す。1回目の結果は消さない。
#   書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4d/p1; mkdir -p $H; SV=../work/ci4/in/real_2004_G_O57wa.json
busy() { pgrep -f "bash .*heavy.sh" > /dev/null; }
echo "==> wait_t8 $(date +%T)"; for i in $(seq 1 1440); do grep -q CI4E_T8_DONE $S/out/ci4e/ci4e_t8.out 2>/dev/null && ! busy && break; sleep 60; done
grep -q CI4E_T8_DONE $S/out/ci4e/ci4e_t8.out || { echo "WAIT D-T8 が終わらない"; exit 1; }
for v in O57zd4 O57zd3; do b0=$(busy && echo 1 || echo 0); echo "==> ui_$v $(date +%T)"
  timeout 7200 node ci4_ui.js $S/out/dot-npb.$v.html $SV $H/ui_$v.json $H/shots_$v > $H/ui_$v.log 2>&1; echo "EXIT ui_$v $? busy_before $b0 busy_after $(busy && echo 1 || echo 0)"
  grep -aE "^(PASS|FAIL) P-1" $H/ui_$v.log | cut -c1-160; done
echo "CI4D_P1_DONE $(date +%T)"
