#!/bin/bash
# CI4 本体B-1 B1-T4・B1-T5 の列（計画 §7.8・§7.10）：確かめの種4つ（2004 巨人 201・2011 日本ハム 201・2007 巨人 201・2013 巨人 201）を、
# v0（B1V0＝hl_b1v0。§7.10 で前の版と同じ記録を確かめた K＝v0 の組み立て）と合わせた版（headless156）で1回ずつ回す。係数は動かさない。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4b1/val; mkdir -p $H; C=$S/work/ci4b1/ci4_cal.js
trap 'echo "B1VAL_DONE $(date +%T)"' EXIT
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^CAL|_DONE|ERR' | tail -2 | cut -c1-260; }
for v in "G 2004" "F 2011" "G 2007" "G 2013"; do set -- $v; t=$1; y=$2
  for hd in hl_b1v0 headless156; do run hl val_${y}${t}_201_$hd 5400 node $C ../$hd $H/val_${y}${t}_201_$hd.json --team $t --year $y --seed 201; done
done
python3 -I $S/work/ci4b1/b1t5_judge.py $H > $H/b1t5_judge.txt 2>&1; echo "EXIT judge $?"; tail -12 $H/b1t5_judge.txt
