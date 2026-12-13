#!/bin/bash
# 納品131：q3.sh と同じだが、区切りのフォルダ（t5/<出力の名前>）を残す（試行の記録を、見本の重みの調べに使うため）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/c131; Q=$1; LOG=$2; HD=${HD:-$S/headless177}; TD=${TD:-t5}; mkdir -p $TD
while true; do
  L=$(flock $Q.lock bash -c "L=\$(head -1 $Q); [ -n \"\$L\" ] && sed -i 1d $Q; echo \"\$L\"")
  [ -z "$L" ] && break
  set -- $L; out=$3
  [ -f $out ] && continue
  b=$(basename $out .json)
  timeout 7000 node --expose-gc --max-old-space-size=2096 probe/run3.js $HD $1 $2 $TD/$b $out $4 >> $LOG 2>&1
done
echo "WORKER_DONE $$" >> $LOG
