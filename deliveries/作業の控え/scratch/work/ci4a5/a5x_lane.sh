#!/bin/bash
# 本体A-5 の追加の確かめ A5-X1（合格の基準の外）。158 と 157 で回す。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4a5/x; P=/home/user/fastapi/deliveries/CI4/本体A-5/道具
trap 'echo "A5X_LANE_DONE $(date +%T)"' EXIT
for V in 158 157; do echo "==> x1_$V $(date +%T)"; bash heavy.sh hl timeout 2400 node $P/ci4_a5x.js ../headless$V $H/x1_$V.json > $H/x1_$V.log 2>&1; echo "EXIT x1_$V $? end=$(date +%T)"; grep -aE '^(PASS|FAIL|UNVERIFIED|INFO|ERR)' $H/x1_$V.log | cut -c1-400; done
