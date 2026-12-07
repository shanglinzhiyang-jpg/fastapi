#!/bin/bash
# S1 の試験 G（2026-12-07 05:38）：計画の S-2[EQ] と S-5[描く・描かない] を動かす台本が無かった（判定の道具は「いつも未確認」にしていた）。計画の基準どおりに動かす。基準は変えない。
#  S-2[EQ]：「EQ の基準のハッシュは S1 で変わるので、S1 の版どうしで2回動かして同じこと」→ p7_a2.js に S1 の版（headless141）を2つ渡す（同じ種 41・3日）。P7-EQ-legacy・shadow・phys が合格なら同じ。
#  S-5[描く・描かない]：state_hash.js（dot-npb-design の道具）で O57w を、画面を描きながら（1）と描かないで（0）6日ずつ。ハッシュが同じなら合格（uiRandPerDay は記録だけ）。
# 時間だけの測定（s1all.sh の F）より前に終わるように、S1 の列 A が動いているあいだに入れる。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; T=$S/work/s1/t; mkdir -p $T
node inputs_protect.js check > $T/laneG_inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $T/$n.log 2>&1; local rc=$?; echo "EXIT $rc" >> $T/$n.log; echo "EXIT $n $rc"; grep -aE '^SUMMARY|SAME-ALL|^done' $T/$n.log | tail -1; }
SH=/home/user/fastapi/.claude/skills/dot-npb-design/scripts/state_hash.js; ST=$S/out/r76/pq_state.json
run hl p7a2_141x2 5400 node p7_a2.js ../headless141 ../headless141 $T/p7a2_141x2 41 3
run browser sh_141_d1 2400 node $SH $S/out/dot-npb.O57w.html $ST 6 1
run browser sh_141_d0 2400 node $SH $S/out/dot-npb.O57w.html $ST 6 0
echo "S1_LANE_G_DONE $(date +%T)"; touch $T/laneG.done
