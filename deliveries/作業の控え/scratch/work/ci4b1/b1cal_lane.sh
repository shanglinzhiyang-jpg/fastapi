#!/bin/bash
# CI4 本体B-1 の係数合わせの列（計画 deliveries/CI4/本体B/CI4_BODY_B_PLAN.md §7.8）。校正の種4つで場面を書き（B1K0）、ci4_fit.js で係数を合わせる。確かめの種はここでは回さない。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4b1/cal; mkdir -p $H; C=$S/work/ci4b1/ci4_cal.js
trap 'echo "B1CAL_DONE $(date +%T)"' EXIT
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^CAL|^FIT|^CHECK|^V0|ERR|_DONE' | tail -3 | cut -c1-260; }
for sd in 101 102; do run hl cap_2004G_$sd 5400 node $C ../hl_b1k0 $H/cal_2004G_$sd.json --team G --seed $sd --capture $H/cap_2004G_$sd.jsonl.gz --every 4; done
for sd in 101 102; do run hl cap_2011F_$sd 5400 node $C ../hl_b1k0 $H/cal_2011F_$sd.json --team F --year 2011 --seed $sd --capture $H/cap_2011F_$sd.jsonl.gz --every 4; done
run hl fit 7200 node --max-old-space-size=6000 $S/work/ci4b1/ci4_fit.js ../hl_b1k0 $H/fit.json $H/cap_2004G_101.jsonl.gz $H/cap_2004G_102.jsonl.gz $H/cap_2011F_101.jsonl.gz $H/cap_2011F_102.jsonl.gz --rounds 4
