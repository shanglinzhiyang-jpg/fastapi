#!/bin/bash
# S1：zh_a3（14:15 の OOM で殺された zh_a2 のやりなおし）。q4 は 17:00 に背景の時間の上限で止まった（待っている間）→ q5：timeout を heavy.sh の中に、setsid で起こす
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; T=../work/s1/t
bash heavy.sh zh timeout 9000 node s1_zh.js ../headless141a $T/zh_a3 $T/zh_a3.json 30 > $T/zh_a3.log 2>&1; echo "EXIT $?" >> $T/zh_a3.log
echo done > $T/q5.done
