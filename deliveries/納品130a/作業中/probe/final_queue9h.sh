#!/bin/bash
# 納品130a の追加の確かめ（README の「replay: 'exact' も同じ最後の状態」を v7 で確かめる）。列 H
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; HD=$S/headless175
cd $S/camp; LOG=res9/final_queue9.log; SV=saves/T2000_0430.json
N="node --expose-gc --max-old-space-size=2096"
say() { echo "$(date -u +%H:%M:%S) H $*" >> $LOG; }
say "start code=$(sha256sum $HD/headless-campaign.js | cut -c1-16)"
REPLAY=exact $N probe/reverify.js $HD $SV res9/reverify_exact_v7.json t9/E0 t9/A1 t9/A2 t9/A3 t9/A4 t9/Ealw t9/C t9/B > res9/reverify_exact_v7.log 2>&1; say "reverify_exact $(tail -1 res9/reverify_exact_v7.log | cut -c1-200)"
say "LANE_H_DONE"
