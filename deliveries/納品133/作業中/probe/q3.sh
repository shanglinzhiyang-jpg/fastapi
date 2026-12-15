#!/bin/bash
# 納品133（132 と同じ）（131 の q3.sh と同じ。1 本の打ち切りの秒は TO で変えられる、既定 7000）：キューから 1 行ずつ取って run3.js で流す。行：<save.json> <spec.json> <out.json> [上書きJSON（空白なし）]
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/c133; Q=$1; LOG=$2; HD=${HD:-$S/headless181}
while true; do
  L=$(flock $Q.lock bash -c "L=\$(head -1 $Q); [ -n \"\$L\" ] && sed -i 1d $Q; echo \"\$L\"")
  [ -z "$L" ] && break
  set -- $L; out=$3
  [ -f $out ] && continue
  timeout ${TO:-7000} node --expose-gc --max-old-space-size=2096 probe/run3.js $HD $1 $2 - $out $4 >> $LOG 2>&1
done
echo "WORKER_DONE $$" >> $LOG
