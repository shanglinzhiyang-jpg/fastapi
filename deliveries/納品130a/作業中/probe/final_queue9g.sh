#!/bin/bash
# 納品130a の追加の確かめ（基準の外。7章の制限 2 を狭める）：区切りの総当たりを B・E0 でも。列 G
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; HD=$S/headless175
cd $S/camp; LOG=res9/final_queue9.log; SV=saves/T2000_0430.json
N="node --expose-gc --max-old-space-size=2096"
say() { echo "$(date -u +%H:%M:%S) G $*" >> $LOG; }
say "start code=$(sha256sum $HD/headless-campaign.js | cut -c1-16)"
for k in E0 B; do $N probe/cp_sweep.js $HD $SV t9/$k res9/cp_sweep_$k.json > res9/cp_sweep_$k.log 2>&1; say "cp_sweep $k $(tail -1 res9/cp_sweep_$k.log | cut -c1-300)"; done
say "LANE_G_DONE"
