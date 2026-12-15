#!/bin/bash
# 納品133：q3.sh と同じ（キューから 1 行ずつ run3.js で流す）。ただし、重い実行が同時に MAXJ（既定 3）本より多くならないよう、行を取る前に、動いている run3.js が MAXJ 本より少なくなるまで待つ（ほかのキューの実行もふくめて数える）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/c133; Q=$1; LOG=$2; HD=${HD:-$S/headless181}; MAXJ=${MAXJ:-3}
while true; do
  exec 9>$S/c133/slot.lock; flock 9
  while [ $(pgrep -fc "^node --expose-gc --max-old-space-size=[0-9]* probe/run3.js") -ge $MAXJ ]; do sleep 15; done
  L=$(flock $Q.lock bash -c "L=\$(head -1 $Q); [ -n \"\$L\" ] && sed -i 1d $Q; echo \"\$L\"")
  [ -z "$L" ] && { flock -u 9; break; }
  set -- $L; out=$3
  [ -f $out ] && { flock -u 9; continue; }
  timeout ${TO:-7000} node --expose-gc --max-old-space-size=2096 probe/run3.js $HD $1 $2 - $out $4 >> $LOG 2>&1 &
  pid=$!; sleep 5; flock -u 9; wait $pid
done
echo "WORKER_DONE $$" >> $LOG
