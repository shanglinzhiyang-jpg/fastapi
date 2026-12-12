#!/bin/bash
# 納品131 事前の調べ：自然な進み（nat）と負けを選ぶ進み（lose）を 3 つの開発用セーブで（30 試合・各 12 回・先読み 6 か所 K4 M12）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; HD=$S/headless176k; cd $S/c131; N="node --expose-gc --max-old-space-size=2096"
lane() { for m in nat lose; do $N probe/nat.js $HD $S/camp/saves/$1.json $m $2 30 12 res/nat_$1_$m.json 4,8,12,16,20,24 4 12 > logs/nat_$1_$m.log 2>&1; done; echo "$(date -u +%T) lane $1 done" >> logs/nat_lanes.log; }
lane T2000_0430 101 & lane F2005_0531 102 & lane G2005_0531 103 & wait
echo "$(date -u +%T) ALL DONE" >> logs/nat_lanes.log
