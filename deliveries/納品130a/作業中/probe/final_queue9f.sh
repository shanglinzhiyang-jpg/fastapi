#!/bin/bash
# 納品130a v7：F（10,000 試行）をヒープ 2096 で 1 本（CMA-09）。dur3（止まったキャンペーンも取り消す前に確かめる）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; HD=$S/headless175
cd $S/camp; mkdir -p res9 t9; LOG=res9/final_queue9.log; SV=saves/T2000_0430.json
say() { echo "$(date -u +%H:%M:%S) F $*" >> $LOG; }
say "start code=$(sha256sum $HD/headless-campaign.js | cut -c1-16)"
rm -rf t9/F2096; node --expose-gc --max-old-space-size=2096 probe/dur3.js $HD $SV spec/D10k.json t9/F2096 res9/F2096.json 10000 100 > res9/F2096.log 2>&1; say "F2096 $(tail -1 res9/F2096.log | cut -c1-400)"
say "LANE_F_DONE"
