#!/bin/bash
# 納品130a v7 の最終の試験・列 C（列 B の後ろを先に流す。列 B はこの手前で止める）：区切りの総当たり（新しい C）→ D1k → m8 → same_hl
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; HD=$S/headless175
cd $S/camp; LOG=res9/final_queue9.log; SV=saves/T2000_0430.json
N="node --expose-gc --max-old-space-size=2096"
say() { echo "$(date -u +%H:%M:%S) C $*" >> $LOG; }
say "start code=$(sha256sum $HD/headless-campaign.js | cut -c1-16)"
$N probe/cp_sweep.js $HD $SV t9/C res9/cp_sweep_C.json > res9/cp_sweep_C.log 2>&1; say "cp_sweep $(tail -1 res9/cp_sweep_C.log | cut -c1-300)"
rm -rf t9/D1kc; $N probe/dur.js $HD $SV spec/D1k.json t9/D1kc res9/D1k.json 1000 100 > res9/D1k.log 2>&1; say "D1k $(tail -1 res9/D1k.log | cut -c1-300)"
node --expose-gc --max-old-space-size=2096 $S/work/mem/t/m8.js $HD $S/work/mem/saves/big.json res9/m8_175.json > res9/m8_175.log 2>&1; say "m8 $(tail -c 300 res9/m8_175.log)"
node --max-old-space-size=2096 $S/harness/same_hl.js $HD $S/headless173u > res9/same_hl.log 2>&1; say "same_hl $(tail -2 res9/same_hl.log | tr '\n' ' ')"
say "LANE_C_DONE"
