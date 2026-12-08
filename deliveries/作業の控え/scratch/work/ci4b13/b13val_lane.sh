#!/bin/bash
# CI4 本体B-1-3 B13-T4・B13-T5 の列（計画 deliveries/CI4/本体B/CI4_BODY_B13_PLAN.md §4・§5）：確かめの種4つ（2004 巨人 401・2011 日本ハム 401・2007 巨人 401・2013 巨人 401）を、
# v0（hl_b1v0）・B-1-2（headless160。参考）・この版（headless164）で1回ずつ回す（ci4_cal.js。係数は動かさない）。あわせて、この版で D3（b13_lgchk.js）を回す。
# b12val_lane.sh の写しで、種・版・lg の道具を変えた。判定は b13t5_judge.py（試験の前に書いた）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4b13/val; mkdir -p $H
TB=/home/user/fastapi/deliveries/CI4/本体B/道具; C=$TB/ci4_cal.js; L=$TB/b13/b13_lgchk.js
trap 'echo "B13VAL_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^CAL|^LGCHK|_DONE|_OK|_NG|ERR' | tail -3 | cut -c1-300; }
for v in "G 2004" "F 2011" "G 2007" "G 2013"; do set -- $v; t=$1; y=$2
  for hd in hl_b1v0 headless160 headless164; do run hl val_${y}${t}_401_$hd 5400 node $C ../$hd $H/val_${y}${t}_401_$hd.json --team $t --year $y --seed 401; done
  run hl lgchk_${y}${t}_401 5400 node $L ../headless164 $H/lgchk_${y}${t}_401.json --team $t --year $y --seed 401
done
python3 -I $TB/b13/b13t5_judge.py $H > $H/b13t5_judge.txt 2>&1; echo "EXIT judge $?"; tail -12 $H/b13t5_judge.txt
