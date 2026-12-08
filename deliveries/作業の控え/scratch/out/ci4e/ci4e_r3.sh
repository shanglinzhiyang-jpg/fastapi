#!/bin/bash
# CI4 第2段.1 D-T10（独立した審査）の材料：ci4_ui3.js（ci4_ui2.js の写し＋表の書き出し）で、試合のあるセーブ（out/r76/pq_state.json）を2日進めた同じ状態の
#   分析タブの写真と表を、O57ze1（審査する版）と O57zd4（直す前の版）で取る。この回の P-1 は再測定に使わない（再測定は ci4e_p1.sh）。heavy.sh を通す。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4e/r3; mkdir -p $H
ST=$S/out/r76/pq_state.json
SV=../work/ci4/in/real_2004_G_O57wa.json node inputs_protect.js check > $H/inputs_r3.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
for v in O57ze1 O57zd4; do echo "==> ui3_$v $(date +%T)"; CI4_DAYS=2 bash heavy.sh browser timeout 3600 node ci4_ui3.js $S/out/dot-npb.$v.html $ST $H/ui3_$v.json $H/shots_$v > $H/ui3_$v.log 2>&1; echo "EXIT ui3_$v $?"; grep -a "^dump\|^days" $H/ui3_$v.log | cut -c1-300; done
echo "CI4E_R3_DONE $(date +%T)"
