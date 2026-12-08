#!/bin/bash
# 本体B-1-2 の作る前の確かめ（計画 CI4_BODY_B12_PLAN.md §3 (i)(ii)）の列。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/ci4b12/pre; mkdir -p $O; T=/home/user/fastapi/deliveries/CI4/本体B/道具/b12_pre.js; C=$S/out/ci4b1/cal
trap 'echo "B12PRE_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $O/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
r() { local n=$1 cls=$2; shift 2; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout 3600 "$@" > $O/$n.log 2>&1; echo "EXIT $n $? end=$(date +%T)"; grep -aE '^(IDENT|LG|IDENT_CMP|ERR)' $O/$n.log | cut -c1-300 | tail -3; }
for c in 2004G_101 2011F_101; do
  r id157_$c stat node $T ident ../headless157 $C/cap_$c.jsonl.gz $O/id157_$c.json --n 200
  r idk1_$c stat node $T ident ../hl_b12k1 $C/cap_$c.jsonl.gz $O/idk1_$c.json --n 200
  r idcmp_$c stat node $T cmp $O/id157_$c.json $O/idk1_$c.json
done
r lg_2004G_101 hl node $T lg ../hl_b12k1 $O/lg_2004G_101.json --team G --seed 101
r lg_2011F_101 hl node $T lg ../hl_b12k1 $O/lg_2011F_101.json --team F --year 2011 --seed 101
