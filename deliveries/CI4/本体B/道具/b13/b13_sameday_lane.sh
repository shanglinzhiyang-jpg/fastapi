#!/bin/bash
# CI4 本体B-1-3 の作る前の調べ：審査 B12-T11 の指摘1 の大きさ（同じ回の中で lg に入る打席）を headless160 で測る列。判定に使わない。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/ci4b13/sameday; mkdir -p $O; T=/home/user/fastapi/deliveries/CI4/本体B/道具/b13/b13_sameday.js
trap 'echo "B13SD_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $O/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
r() { local n=$1; shift; echo "==> $n $(date +%T)"; bash heavy.sh hl timeout 3600 node $T "$@" > $O/$n.log 2>&1; echo "EXIT $n $? end=$(date +%T)"; grep -aE '^(SAMEDAY|ERR)' $O/$n.log | cut -c1-1500 | tail -2; }
r sd_2004G_101 ../headless160 $O/sd_2004G_101.json --team G --seed 101
r sd_2011F_101 ../headless160 $O/sd_2011F_101.json --team F --year 2011 --seed 101
