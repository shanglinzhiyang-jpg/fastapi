#!/bin/bash
# 納品130a の追加の調べ：耐久 F の 1 回目（種 777）で、v6.4 と v7 の台帳が分かれる試合を見つける。列 I（v6.4）・J（v7）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
cd $S/camp; LOG=res9/final_queue9.log; SV=saves/T2000_0430.json
N="node --expose-gc --max-old-space-size=2096"
say() { echo "$(date -u +%H:%M:%S) $L $*" >> $LOG; }
L=$1; HD=$S/$2; D=t9x/F0_$1
say "start hd=$2 code=$(sha256sum $HD/headless-campaign.js | cut -c1-16)"
rm -rf $D; $N probe/run.js $HD $SV spec/F0.json $D res9/F0_$1.json > res9/F0_$1.log 2>&1; say "F0 $(tail -c 300 res9/F0_$1.log)"
say "LANE_${L}_DONE"
