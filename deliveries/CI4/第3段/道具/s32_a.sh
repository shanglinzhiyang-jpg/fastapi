#!/bin/bash
# CI4 第3段.2（O57zg2・headless157）：ヘッドレスの試験の列。計画 deliveries/CI4/第3段/CI4_S3_2_PLAN.md §2 の S32-T4・S32-T3・S32-T9・S32-T6（ヘッドレス）。
# 前の版は headless156（O57zg1）。S32-T3 の 156 の側（quick・fix2・memo・own2・shB）は、本体B-1 の列（out/ci4b1/t/a）の出力を使い、比べは judge_s32.py でする。
# S32-T9 の「前の版」は、第3段.1 のときと同じ headless152x（足した欄の無い版）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/s32/a; mkdir -p $H/tmp
D3=/home/user/fastapi/deliveries/CI4/第3段/道具; W31=$S/work/s31; W4=$S/work/ci4a4; TA=/home/user/fastapi/deliveries/CI4/本体A/道具; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json
trap 'echo "S32_A_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs_a.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh hl timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^(PASS|FAIL|UNVERIFIED|INFO S32|SAME-ALL|ERR|S32_|S31)' | cut -c1-240 | tail -8; }
# S32-T4（指摘1）：監督の1球・申告敬遠を入れた試合采配を、HL_PDB と比べる。157 と 156 で同じ道具
for V in 157 156; do run t4m_$V 3600 node $D3/s32_t4m.js ../headless$V $H/t4m_$V.json --seed 21 --team G --every 3 --games 2; done
# S32-T3：legacy・shadow で変わらない
run same_hl 5400 node $K/same_hl.js ../headless157 ../headless156
run quick_157 3600 node ci4_quick.js ../headless157 $SV $H/quick_157.json
run fix2_157 3600 node ci4_fix2.js ../headless157 $SV $H/fix2_157.json
run memo_157 3600 node ci4_memo.js ../headless157 $H/memo_157.json --save $SV
run own2_157 3600 node ci4_own2.js ../headless157 $H/own2_157.json --save $ST --games 2 --seed 31
run shB_157 7200 node --expose-gc $TA/ci4_shB.js ../headless157 $H/shB_157.json
# S32-T9：第3段.1 の試験をこの版で（第3段.1 と同じ引数。152y の所を 157 にした）
run t4_legacy 2400 node $W31/s31_t4.js ../headless157 $H/t4_legacy.json
run t4_phys 2400 node $W31/s31_t4.js ../headless157 $H/t4_phys.json --phys physics-v1
run t5r 2400 node $D3/s31_t5r.js ../headless157 ../headless152x $H/t5r.json $H/tmp
run t6 2400 node $W31/s31_t6.js ../headless157 ../headless152x $H/t6.json $H/tmp
rm -rf $H/tmp
# S32-T6（ヘッドレス）：perf_a4 を 156・157 の legacy・shadow で5周（周ごとに版の順を入れかえる）
for k in 1 2 3 4 5; do if [ $((k % 2)) = 1 ]; then VS="156 157"; else VS="157 156"; fi
  for M in legacy shadow; do for V in $VS; do run perf_${V}_${M}_$k 1800 node $W4/perf_a4.js ../headless$V $M $H/perf_${V}_${M}_$k.json; done; done; done
