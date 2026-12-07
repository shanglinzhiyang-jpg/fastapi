#!/bin/bash
# CI4 本体A-4（O57zf6・headless152z）：ヘッドレスの列。計画 deliveries/CI4/本体A-4/CI4_BODY_A4_PLAN.md §2・§5。前の版は 第3段.1（O57zf5・headless152y）。
# 前の版の出力が無い道具は、前の版とこの版の両方で回して比べる。どの終わり方でも CI4A4_A_DONE を出す。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4a4b/a; mkdir -p $H; W=$S/work/ci4a4; W3=$S/work/ci4a3; W2=$S/work/ci4a2
SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; TA=/home/user/fastapi/deliveries/CI4/本体A/道具; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
trap 'echo "CI4A4_A_DONE $(date +%T)"' EXIT
# 自分のほかの列（第3段.1・2.2c-2 のブラウザ）と重ねないため、その終わりを待つ（回帰試験 r110〜 とは重なる。各回の others に書く）
echo "==> wait $(date +%T)"; for i in $(seq 1 1440); do grep -q S31_A_DONE $S/out/s31t/s31_a.out 2>/dev/null && break; sleep 30; done; grep -q S31_A_DONE $S/out/s31t/s31_a.out 2>/dev/null || { echo "WAIT 待ちが終わらない（回さなかった）"; exit 1; }; echo "==> go $(date +%T)"
node inputs_protect.js check > $H/inputs_a.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh hl timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^(PASS|FAIL|UNVERIFIED) |SAME-ALL|^ERR|PERF' | cut -c1-220 | tail -12; }
# A4-T2：別のプロセスで2回ずつ
for V in 152y 152z; do for k in 1 2; do run exp_${V}_$k 1800 node $W/ci4_a4.js ../headless$V $H/exp_${V}_$k.json --parts export --exp $H/exp_${V}_$k.live.json; done; done
# A4-T3・A4-T6b・A4-T9b（両方）、A4-T4（両方。gc）、A4-T5（この版。1シーズン shadow）
for V in 152y 152z; do run a4_${V} 3600 node $W/ci4_a4.js ../headless$V $H/a4_${V}.json --parts t3,t6b,t9b; done
for V in 152y 152z; do run t4_${V} 1800 node --expose-gc $W/ci4_a4.js ../headless$V $H/t4_${V}.json --parts t4; done
run t5_152z 5400 node $W/ci4_a4.js ../headless152z $H/t5_152z.json --parts t5
# A4-T7
run same_hl 5400 node $K/same_hl.js ../headless152z ../headless152y
for V in 152y 152z; do run quick_$V 3600 node ci4_quick.js ../headless$V $SV $H/quick_$V.json; done
python3 -I $S/work/ci4e/t22/qcmp22.py $H/quick_152y.json $H/quick_152z.json > $H/qcmp22.txt 2>&1; echo "EXIT qcmp22 $?"; tail -1 $H/qcmp22.txt
for V in 152y 152z; do run fix2_$V 3600 node ci4_fix2.js ../headless$V $SV $H/fix2_$V.json; run memo_$V 3600 node ci4_memo.js ../headless$V $H/memo_$V.json --save $SV; run own2_$V 3600 node ci4_own2.js ../headless$V $H/own2_$V.json --save $ST --games 2 --seed 31; done
# A4-T9
for V in 152y 152z; do run n1_$V 1800 node $W3/ci4_a3n1.js ../headless$V $H/n1_$V.json; mkdir -p $H/tmpA3_$V $H/tmpA2_$V
  run a3_$V 5400 node $W3/ci4_a3.js ../headless$V $H/a3_$V.json --parts t5,t5c --tmp $H/tmpA3_$V
  run shA2_$V 3600 node --expose-gc $W2/ci4_shA2.js ../headless$V $H/shA2_$V.json --parts t8ab,t8c,t8d,t8e,t8h --tmp $H/tmpA2_$V; done
# A4-T8
for V in 152y 152z; do run shB_$V 7200 node --expose-gc $TA/ci4_shB.js ../headless$V $H/shB_$V.json; done
# A4-T10：5周、前の版とこの版を交互に（legacy・shadow）
for k in 1 2 3 4 5; do for M in legacy shadow; do for V in 152y 152z; do run perf_${V}_${M}_$k 1800 node $W/perf_a4.js ../headless$V $M $H/perf_${V}_${M}_$k.json; done; done; done
rm -rf $H/tmpA3_152y $H/tmpA3_152z $H/tmpA2_152y $H/tmpA2_152z
