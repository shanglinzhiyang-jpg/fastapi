#!/bin/bash
# c2（本体A-2 の A2-T12 の測りなおし）のあとに回す列。書いた時刻はファイルの保存の時刻を見ること。
#  1. 2.2c-2 §4.5：O57zf3 で ci4k_ui7.js を1回（§4.2 と同じ球数・同じ表の幅か。判定には使わない）
#  2. 第3段.1 §3 手順2：道具（s31_t2・s31_t4・s31_t5・s31_t6）を前の版（headless152w）だけで回し、道具が動くこと・「同じ」と出ることを確かめる
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness
trap 'echo "LANE2_DONE $(date +%T)"' EXIT
for i in $(seq 1 2880); do grep -q CI4A2_C2_DONE $S/out/ci4a2/ci4a2_c2.out 2>/dev/null && break; sleep 30; done
node inputs_protect.js check > $S/out/lane2/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
P=$S/out/ci4k/pre3
echo "==> pre3 $(date +%T)"; CI4_DAYS=2 bash heavy.sh browser timeout 1800 node ../work/ci4k/ci4k_ui7.js $S/out/dot-npb.O57zf3.html $S/out/r76/pq_state.json $P/pre_O57zf3_1.json $P/shots_1 > $P/pre_1.log 2>&1; echo "EXIT pre3 $? $(date +%T)"
W=$S/out/s31v; mkdir -p $W/tmp
echo "==> s31_t4 $(date +%T)"; bash heavy.sh hl timeout 1800 node ../work/s31/s31_t4.js ../headless152w $W/t4_152w.json > $W/t4_152w.log 2>&1; echo "EXIT s31_t4 $? $(date +%T)"
echo "==> s31_t6 $(date +%T)"; bash heavy.sh hl timeout 1800 node ../work/s31/s31_t6.js ../headless152w ../headless152w $W/t6_152w.json $W/tmp > $W/t6_152w.log 2>&1; echo "EXIT s31_t6 $? $(date +%T)"
echo "==> s31_t5 $(date +%T)"; bash heavy.sh hl timeout 1800 node ../work/s31/s31_t5.js ../headless152w ../headless152w $W/t5_152w.json $W/tmp > $W/t5_152w.log 2>&1; echo "EXIT s31_t5 $? $(date +%T)"
echo "==> s31_t2 $(date +%T)"; bash heavy.sh hl timeout 3600 node --expose-gc ../work/s31/s31_t2.js ../headless152w $W/t2_152w.json > $W/t2_152w.log 2>&1; echo "EXIT s31_t2 $? $(date +%T)"
rm -rf $W/tmp
