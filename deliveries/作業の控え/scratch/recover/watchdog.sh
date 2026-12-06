#!/bin/bash
# 再生の見張り：試験を待つだけの台本（sleep を差しかえたので空回りする）が 90 秒を超えたら止める。ビルド・台帳の道具が動いているときは止めない。
R=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/recover
while pgrep -f "replay.py 198" > /dev/null; do
  for p in $(ps -eo pid,etimes,cmd | grep -a "recover/cmd/[0-9]*\.sh" | grep -v grep | awk '$2>90{print $1}'); do
    pg=$(ps -o pgid= -p $p | tr -d ' '); [ -z "$pg" ] && continue
    if ps -eo pgid,cmd | awk -v g=$pg '$1==g' | grep -aqE "build\.py|headless-cli\.mjs|inputs_protect|build_variant|gzip|tar "; then continue; fi
    echo "$(date +%T) kill pgid $pg ($(ps -o cmd= -p $p | cut -c1-120)) :: $(ps -eo pgid,cmd | awk -v g=$pg '$1==g' | cut -c1-200 | tr '\n' ' ')" >> $R/watchdog.log
    /bin/kill -TERM -- -$pg 2>/dev/null
  done
  sleep 10
done
