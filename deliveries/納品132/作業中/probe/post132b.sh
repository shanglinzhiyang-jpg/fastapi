#!/bin/bash
# 納品132：2 回目のコンテナの再起動のあと、devB の chain（CMD-13）だけを最初から流しなおす
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/c132; HD=$S/headless180; P=$S/c132/post; LOG=$P/post.log
say(){ echo "$(date -u +%H:%M:%S) $*" >> $LOG; }
OV='{"searchVersion":4}'
say "post-b start code=$(sha256sum $HD/headless-campaign.js | cut -c1-16)"
say "lane1 chain devB chain restart"; node probe/pr4_chain.js $HD $S/camp/saves/T2000_0430.json $S/camp/spec/B.json $P/pr_devB chain "$OV" > $P/pr_devB_chain.log 2>&1; say "lane1 chain devB chain exit=$?"; say "LANE1_DONE"; say "POST_ALL_DONE"
