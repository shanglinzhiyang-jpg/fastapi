#!/bin/bash
# 納品133 133-5：最終評価のキュー（f2）の worker が 1 つ終わるごとに、空いた枠で次の組を始める（同時に重いものは 3 つまで）。
#  枠 1：耐久 DUR 1024MiB → 再開 CMD-13（devB：full・chain）
#  枠 2：耐久 DUR 2096MiB → 再開 CMD-13（W-reg 9103：full・chainW）→ 先読みの止め方（FF-reg2：full・chainL・chainK）
#  枠 3：互換 CMD-14・CMD-22・CMD-15（cmd14_compat133.sh：180 と 181）→ CMD-21（版 5 の部品を全部切ったもの OFF と版 3 D、181 で 5 組）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/c132; HD=${HD:-$S/headless181}; FL=$S/c133/f2/log.txt; P=$S/c133/post; mkdir -p $P $S/c133/f2x; LOG=$P/post.log
say() { echo "$(date -u +%H:%M:%S) $*" >> $LOG; }
waitslot() { until [ "$(grep -c WORKER_DONE $FL 2>/dev/null)" -ge $1 ]; do sleep 60; done; }
OV='{"searchVersion":5}'; OFF='{"searchVersion":5,"searchOptions":{"injWait":false,"asc":{"laGate":false,"defer":false,"dep":false,"modes":false,"stage":false}}}'
CH=$S/c133/probe/pr4_chain133.js; c=$S/camp; d=$S/c131
lane1() { waitslot 1; say "lane1 DUR1024 start"; node --expose-gc --max-old-space-size=1024 $S/c131/probe/dur4.js $HD $c/saves/T2000_0430.json $S/c133/spec/DUR10k_v5.json $P/dur1024 $P/dur1024.json 10000 > $P/dur1024.log 2>&1; say "lane1 DUR1024 exit=$?";
  for w in full chain; do node $CH $HD $c/saves/T2000_0430.json $c/spec/B.json $P/pr_devB $w "$OV" > $P/pr_devB_$w.log 2>&1; say "lane1 chain devB $w exit=$?"; done; say "LANE1_DONE"; }
lane2() { waitslot 2; say "lane2 DUR2096 start"; node --expose-gc --max-old-space-size=2096 $S/c131/probe/dur4.js $HD $c/saves/T2000_0430.json $S/c133/spec/DUR10k_v5.json $P/dur2096 $P/dur2096.json 10000 > $P/dur2096.log 2>&1; say "lane2 DUR2096 exit=$?";
  for w in full chainW; do node $CH $HD $d/saves/L2018_0531.json $d/spec/final/W_L2018_0531_9103.json $P/pr_W9103 $w "$OV" > $P/pr_W9103_$w.log 2>&1; say "lane2 chainW W9103 $w exit=$?"; done
  for w in full chainL chainK; do node $CH $HD $d/saves/M2010dh_0531.json $d/spec/final/FF_M2010dh_0531_9601.json $P/pr_FF2 $w "$OV" > $P/pr_FF2_$w.log 2>&1; say "lane2 FFreg2 $w exit=$?"; done; say "LANE2_DONE"; }
lane3() { waitslot 3; say "lane3 compat start"; HD=$HD bash $S/c133/probe/cmd14_compat133.sh > $P/compat.out 2>&1; say "lane3 compat exit=$?"
  cd $S/c133; for L in OFF D; do J=$OFF; [ $L = D ] && J='{"searchVersion":3}'; bash probe/mkreg.sh $S/c133/f2x $L "$J" | grep -E '/(devB|devC|FFreg|W9103|W9104)__' ; done > $P/f2x_q.txt
  while read sv sp out js; do timeout 7000 node --expose-gc --max-old-space-size=2096 probe/run3.js $HD $sv $sp - $out "$js" >> $P/f2x.log 2>&1; say "lane3 f2x $(basename $out) exit=$?"; done < $P/f2x_q.txt; say "LANE3_DONE"; }
say "post start code=$(sha256sum $HD/headless-campaign.js | cut -c1-16)"; lane1 & lane2 & lane3 & wait; say "POST_ALL_DONE"
