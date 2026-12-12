#!/bin/bash
# 130b：キューから 1 行ずつ取って流す。行：<HD> <save> <set> <seed> <strategy> <out.json> [SVER]
cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/camp; Q=$1; LOG=$2
while true; do
  L=$(flock $Q.lock bash -c "L=\$(head -1 $Q); [ -n \"\$L\" ] && sed -i 1d $Q; echo \"\$L\"")
  [ -z "$L" ] && break
  set -- $L; out=$6
  [ -f $out ] && continue
  SVER=$7 timeout 3000 node --expose-gc --max-old-space-size=2096 probe/cmp2.js $1 saves/$2.json $3 $4 $5 $out >> $LOG 2>&1
done
echo "WORKER_DONE $$" >> $LOG
