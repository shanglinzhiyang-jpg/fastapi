#!/bin/bash
# CM-11：3球団・年 × 条件2組 × 種4 × (smart, naive)。キューから1本ずつ取って流す（同時に動かす数＝この台本を起動した数）
cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/camp; Q=res/cmp_queue.txt
while true; do
  L=$(flock res/cmp.lock bash -c 'L=$(head -1 res/cmp_queue.txt); [ -n "$L" ] && sed -i 1d res/cmp_queue.txt; echo "$L"')
  [ -z "$L" ] && break
  set -- $L; out=res/cmp_$1_$2_$3_$4.json
  [ -f $out ] && continue
  timeout 3000 node --expose-gc --max-old-space-size=2096 probe/cmp.js /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/headless174 saves/$1.json $2 $3 $4 $out >> res/cmp.log 2>&1
done
echo "WORKER_DONE $$" >> res/cmp.log
