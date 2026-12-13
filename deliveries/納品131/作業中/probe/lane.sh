#!/bin/bash
# 納品131：耐久・再開・互換の仕事を 1 行ずつ取って流す（行＝シェルのコマンド）。凍結したコード（headless177）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/c131; Q=$1; LOG=$2
while true; do
  L=$(flock $Q.lock bash -c "L=\$(head -1 $Q); [ -n \"\$L\" ] && sed -i 1d $Q; echo \"\$L\"")
  [ -z "$L" ] && break
  echo "$(date -u +%H:%M:%S) START $L" >> $LOG; bash -c "$L"; echo "$(date -u +%H:%M:%S) END rc=$? $L" >> $LOG
done
echo "LANE_DONE $$" >> $LOG
