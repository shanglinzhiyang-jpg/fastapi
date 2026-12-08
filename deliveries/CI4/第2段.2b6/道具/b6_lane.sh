#!/bin/bash
# CI4 第2段.2b-6（headless161）：ヘッドレスの試験の列。計画 deliveries/CI4/第2段.2b6/CI4_S2_2b6_PLAN.md §2 の B6-T2〜B6-T6。
# 比べる相手は headless159。159 の側の出力は第2段.2b-5 の列（out/b2b5/a。同じ道具・同じ引数）を使う（計画 §4）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/b2b6/a; mkdir -p $H
P=/home/user/fastapi/deliveries/CI4/第2段.2b6/道具; P5=/home/user/fastapi/deliveries/CI4/第2段.2b5/道具; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; HT=$S/out/dot-npb.O57zg2.html
trap 'echo "B6_LANE_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh hl timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^(PASS|FAIL|UNVERIFIED|INFO|SAME-ALL|ERR|CI4B)' | cut -c1-240 | tail -8; }
# B6-T2・B6-T3
run own6_161 5400 node $P/ci4_own6.js ../headless161 $H/own6_161.json --save $ST --games 2 --seed 31 --from 2 --days 15
# B6-T4
run same_hl 5400 node $K/same_hl.js ../headless161 ../headless159
run quick_161 3600 node ci4_quick.js ../headless161 $SV $H/quick_161.json
# B6-T5（第2段.2b-5 の列と同じ引数）
run own2_161 3600 node ci4_own2.js ../headless161 $H/own2_161.json --save $ST --games 2 --seed 31
run own3_161 3600 node ci4_own3.js ../headless161 $H/own3_161.json --save $ST --games 2 --seed 31 --pa 15
run own4_161 3600 node ci4_own4.js ../headless161 $H/own4_161.json --save $ST --html $HT --games 2 --seed 31 --pa 15
run own5_161 5400 node $P5/ci4_own5.js ../headless161 $H/own5_161.json --save $ST --games 2 --seed 31 --from 2 --days 15
# B6-T6
run fix2_161 3600 node ci4_fix2.js ../headless161 $SV $H/fix2_161.json
run memo_161 3600 node ci4_memo.js ../headless161 $H/memo_161.json --save $SV
