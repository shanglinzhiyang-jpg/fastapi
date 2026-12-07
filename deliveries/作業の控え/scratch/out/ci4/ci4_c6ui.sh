#!/bin/bash
# CI4 第1段（2026-12-07 05:58）：F3（分析タブの表）を作りなおした O57zc6 で、まず U-1・P-1（ci4_ui.js）だけを回し、写真を見てから残りの列（ci4_c6a.sh・ci4_c6b.sh）を入れる。
# O57zc5 の F3（セルの中で何でも折り返す）は、列の多い表で数字が1〜3文字ずつに折れて読めなくなった（h_O57zc5_stopped/shots/ci4_plog_320.png）。基準は計画のまま。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; I=$S/out/ci4/i; SV=../work/ci4/in/real_2004_G_O57wa.json
node inputs_protect.js check > $I/inputs_ui.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
echo "==> ui $(date +%T)"; bash heavy.sh browser timeout 7200 node ci4_ui.js $S/out/dot-npb.O57zc6.html $SV $I/ui.json $I/shots > $I/ui.log 2>&1; echo "EXIT ui $?"; grep -a SUMMARY $I/ui.log | tail -1
echo "CI4_C6UI_DONE $(date +%T)"
