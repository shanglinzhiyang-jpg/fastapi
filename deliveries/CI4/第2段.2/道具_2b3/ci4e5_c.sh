#!/bin/bash
# CI4 第2段.2b-3：I-T8 の G-T8c（'all' で1つ・元にもどして1つ、を混ざるまで）を headless152r で。ci4e4_c.sh の写しから変えた。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4e5/a; mkdir -p $H; ST=$S/out/r76/pq_state.json
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; }
run hl own2_g8c 3600 node ci4_own2.js ../headless152r $H/own2_g8c.json --save $ST --games 2 --seed 31 --g8c
grep -aE '^(PASS|FAIL|UNVERIFIED|INFO) ' $H/own2_g8c.log | cut -c1-200
echo "CI4E5_C_DONE $(date +%T)"
