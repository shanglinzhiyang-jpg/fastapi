#!/bin/bash
# 修正51-2 F512-T4 の3回目（道具 f512_hl.js 版4：版3は注が後ろの宣言を飲みこみ "mine is not defined" で止まった）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/f512/t; W=$S/out/f512/w; T=$S/work/f512/f512_hl.js
trap 'echo "T4C_DONE $(date +%T)"' EXIT
echo "==> t4c $(date +%T)"; bash heavy.sh hl timeout 7200 node $T t4 ../headless155 $W $H/t4c.json 21 40 > $H/t4c.log 2>&1; echo "EXIT t4c $? end=$(date +%T)"; grep -av '^heavy.sh' $H/t4c.log | grep -aE 'F512|PASS|FAIL|UNVERIFIED|ERROR|FOUND' | tail -4 | cut -c1-260
