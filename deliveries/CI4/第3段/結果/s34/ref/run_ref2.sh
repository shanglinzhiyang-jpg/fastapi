#!/bin/bash
# 第3段.4 の参考の測り（判定に使わない）。heavy.sh の hl を通す。
cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness
for V in 162 157; do echo "==> ref2_$V $(date +%T)"; bash heavy.sh hl timeout 1800 node --expose-gc /home/user/fastapi/deliveries/CI4/第3段/道具/s34_cache_ref2.js ../headless$V /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/s32/in/s32_2y.json /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/s34/ref/cache_ref2_$V.json > /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/s34/ref/cache_ref2_$V.log 2>&1; echo "EXIT ref2_$V $? end=$(date +%T)"; done
echo "S34_REF2_DONE $(date +%T)"
