#!/bin/bash
# S1 の試験 G2（2026-12-07 05:50）：列 G の S-2[EQ]（p7a2_141x2）で P7-EQ-phys が FAIL。状態・乱数・成績・物理の集計のハッシュは2回とも同じで、
# 打球の記録の比べ（logSameWithoutFx）だけが false。道具が新しい版の側だけ play.fx を除いて比べていたため（同じ版どうしだと必ず食いちがう）。
# 道具を基準の文（「打球の記録は play.fx を除くと同じ」）どおり両方の側で除くように直し（harness/p7_a2.js、fx も含めた比べ logSameFull も記録）、同じ引数で測りなおす。基準は変えない。最初の FAIL は消さずに報告に書く。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; T=$S/work/s1/t
node inputs_protect.js check > $T/laneG2_inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $T/$n.log 2>&1; local rc=$?; echo "EXIT $rc" >> $T/$n.log; echo "EXIT $n $rc"; grep -aE '^SUMMARY' $T/$n.log | tail -1; }
run hl p7a2_141x2b 5400 node p7_a2.js ../headless141 ../headless141 $T/p7a2_141x2b 41 3
echo "S1_LANE_G_DONE G2 $(date +%T)"
