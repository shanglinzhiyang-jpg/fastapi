#!/bin/bash
# CI4 本体B-1-3 の作る前の確かめ (i)(ii)（計画 deliveries/CI4/本体B/CI4_BODY_B13_PLAN.md §7 の 2・§8.2。判定に使わない）と、そのあとの確かめの種 401 の列。
#  (i)  B-1-2 の校正の場面（lg のある view。out/ci4b12/cal/cap_<種>_101.jsonl.gz）を 200 場面、lg をそのまま渡して headless160 と headless164 の _test.evaluate を回し、値の hash を比べる（b13_pre.js）。
#  (ii) 校正の種 2004 巨人 101 で D3（b13_lgchk.js）を headless164 で回す（差 0・同じ回でちがう組 0）。
#  (i)(ii) がどちらも期待どおり（IDENT_LG_CMP の same が2つとも true・LGCHK_OK）なら、続けて確かめの種 401 の列（b13val_lane.sh）を回す。そうでなければ止める（式を見なおす）。
# 書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4b13/pre; mkdir -p $H
TB=/home/user/fastapi/deliveries/CI4/本体B/道具/b13; CAP=$S/out/ci4b12/cal
trap 'echo "B13PRE_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^IDENT|^LGCHK|_DONE|_OK|_NG|ERR' | tail -3 | cut -c1-400; }
ok=1
for k in 2004G_101 2011F_101; do
  for hd in headless160 headless164; do run hl id_${hd}_$k 1800 node $TB/b13_pre.js ident ../$hd $CAP/cap_$k.jsonl.gz $H/id_${hd}_$k.json --n 200; done
  node $TB/b13_pre.js cmp $H/id_headless160_$k.json $H/id_headless164_$k.json > $H/idcmp_$k.log 2>&1; rc=$?; echo "EXIT idcmp_$k $rc"; cat $H/idcmp_$k.log | cut -c1-400; [ $rc = 0 ] || ok=0
done
run hl lgchk_2004G_101 5400 node $TB/b13_lgchk.js ../headless164 $H/lgchk_2004G_101.json --team G --year 2004 --seed 101
grep -aq '^LGCHK_OK' $H/lgchk_2004G_101.log || ok=0
echo "B13PRE_RESULT ok=$ok $(date +%T)"
if [ $ok = 1 ]; then bash $S/work/ci4b13/b13val_lane.sh; else echo "STOP 作る前の確かめが期待どおりでないので、確かめの種 401 の列を回さない"; fi
