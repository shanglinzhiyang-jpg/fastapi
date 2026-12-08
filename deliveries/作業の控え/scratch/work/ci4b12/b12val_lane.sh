#!/bin/bash
# CI4 本体B-1-2 B12-T4・B12-T5 の列（計画 deliveries/CI4/本体B/CI4_BODY_B12_PLAN.md §4・§5）：確かめの種4つ（2004 巨人 301・2011 日本ハム 301・2007 巨人 301・2013 巨人 301）を、
# v0（hl_b1v0）・B-1（headless157。参考）・この版（headless160）で1回ずつ回す（ci4_cal.js。係数は動かさない）。あわせて、この版で lg の範囲を確かめる（b12_lgr.js）。
# 判定は b12t5_judge.py（試験の前に書いた）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4b12/val; mkdir -p $H
TB=/home/user/fastapi/deliveries/CI4/本体B/道具; C=$TB/ci4_cal.js; L=$TB/b12_lgr.js
trap 'echo "B12VAL_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^CAL|^LG|_DONE|_OK|_NG|ERR' | tail -3 | cut -c1-300; }
for v in "G 2004" "F 2011" "G 2007" "G 2013"; do set -- $v; t=$1; y=$2
  for hd in hl_b1v0 headless157 headless160; do run hl val_${y}${t}_301_$hd 5400 node $C ../$hd $H/val_${y}${t}_301_$hd.json --team $t --year $y --seed 301; done
  run hl lgr_${y}${t}_301 5400 node $L lg ../headless160 $H/lgr_${y}${t}_301.json --team $t --year $y --seed 301
done
python3 -I $TB/b12t5_judge.py $H > $H/b12t5_judge.txt 2>&1; echo "EXIT judge $?"; tail -12 $H/b12t5_judge.txt
