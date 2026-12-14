#!/bin/bash
# 納品132 132-4 の残り：最終評価のキューの worker が 1 つ終わるごとに、空いた枠で次の組を始める（同時に重いものは 3 つまで）。
#  枠 1：耐久 DUR 1024MiB → 再開 CMD-13（devB：full・chain）
#  枠 2：耐久 DUR 2096MiB → 再開 CMD-13（W-reg 9103：full・chainW）
#  枠 3：互換 CMD-14・CMD-15（cmd14_compat.sh：179 と 180、same_hl・m8・cm15）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/c132; HD=$S/headless180; FL=$S/c132/f1/log.txt; P=$S/c132/post; mkdir -p $P; LOG=$P/post.log
say() { echo "$(date -u +%H:%M:%S) $*" >> $LOG; }
waitslot() { until [ "$(grep -c WORKER_DONE $FL)" -ge $1 ]; do sleep 60; done; }
OV='{"searchVersion":4}'
lane1() { waitslot 1; say "lane1 DUR1024 start"; node --expose-gc --max-old-space-size=1024 $S/c131/probe/dur4.js $HD $S/camp/saves/T2000_0430.json $S/c132/spec/DUR10k_v4.json $P/dur1024 $P/dur1024.json 10000 > $P/dur1024.log 2>&1; say "lane1 DUR1024 exit=$?";
  say "lane1 chain devB start"; for w in full chain; do node probe/pr4_chain.js $HD $S/camp/saves/T2000_0430.json $S/camp/spec/B.json $P/pr_devB $w "$OV" > $P/pr_devB_$w.log 2>&1; say "lane1 chain devB $w exit=$?"; done; say "LANE1_DONE"; }
lane2() { waitslot 2; say "lane2 DUR2096 start"; node --expose-gc --max-old-space-size=2096 $S/c131/probe/dur4.js $HD $S/camp/saves/T2000_0430.json $S/c132/spec/DUR10k_v4.json $P/dur2096 $P/dur2096.json 10000 > $P/dur2096.log 2>&1; say "lane2 DUR2096 exit=$?";
  say "lane2 chainW W9103 start"; for w in full chainW; do node probe/pr4_chain.js $HD $S/c131/saves/L2018_0531.json $S/c131/spec/final/W_L2018_0531_9103.json $P/pr_W9103 $w "$OV" > $P/pr_W9103_$w.log 2>&1; say "lane2 chainW W9103 $w exit=$?"; done; say "LANE2_DONE"; }
lane3() { waitslot 3; say "lane3 compat start"; HD=$HD bash probe/cmd14_compat.sh > $P/compat.out 2>&1; say "lane3 compat exit=$?"; say "LANE3_DONE"; }
say "post start code=$(sha256sum $HD/headless-campaign.js | cut -c1-16)"; lane1 & lane2 & lane3 & wait; say "POST_ALL_DONE"
