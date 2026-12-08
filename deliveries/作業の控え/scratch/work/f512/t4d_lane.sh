#!/bin/bash
# 修正51-2 F512-T4 の4回目：t4c（種 21〜40 を1つのプロセスで）は種ごとにメモリが約1.5GB ずつ増え、7種目（種 27）で OOM で止まった（種 21〜26 は探し終えて見つからず＝t4c.json）。
# ここでは道具（f512_hl.js 版4、変えない）を種ごとに別のプロセスで回す（種 27〜40）。見つかったらそこでやめる。基準・手順は変えない。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/f512/t; W=$S/out/f512/w; T=$S/work/f512/f512_hl.js
trap 'echo "T4D_DONE $(date +%T)"' EXIT
for s in $(seq 27 40); do
  echo "==> t4d_$s $(date +%T)"; bash heavy.sh hl timeout 1500 node $T t4 ../headless155 $W $H/t4d_$s.json $s $s > $H/t4d_$s.log 2>&1; echo "EXIT t4d_$s $? end=$(date +%T)"
  grep -av '^heavy.sh' $H/t4d_$s.log | grep -aE 'seed|F512|PASS|FAIL|ERROR|FOUND' | tail -3 | cut -c1-300
  grep -aq FOUND $H/t4d_$s.log && { echo "T4D_FOUND seed $s"; break; }
done
