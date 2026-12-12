#!/bin/bash
# 納品130a の追加の調べ：耐久 F の 2 回目（種 778、予算 7,069 = 130 の流しなおしと同じ）を v7 で流し、v6.4（130 の t7/Fblk/s778、58 試合目で行き詰まり）と台帳を比べる
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
cd $S/camp; LOG=res9/final_queue9.log; SV=saves/T2000_0430.json
N="node --expose-gc --max-old-space-size=2096"
say() { echo "$(date -u +%H:%M:%S) K $*" >> $LOG; }
HD=$S/headless175; D=t9x/F778_J
say "start hd=headless175 code=$(sha256sum $HD/headless-campaign.js | cut -c1-16)"
rm -rf $D; $N probe/run.js $HD $SV spec/F778.json $D res9/F778_J.json > res9/F778_J.log 2>&1; say "F778 $(tail -c 300 res9/F778_J.log)"
say "LANE_K_DONE"
