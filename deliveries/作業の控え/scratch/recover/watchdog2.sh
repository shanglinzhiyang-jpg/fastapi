#!/bin/bash
# 見張り2：再生の中から起きた試験の列（lane・queue・heavy.sh など）が 60 秒を超えて残っていたら、そのグループを止める
R=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/recover
while pgrep -f "replay.py 198" > /dev/null; do
  ps -eo pid,pgid,etimes,cmd | grep -a -E "scratchpad/(out|work)/[^ ]*\.sh|heavy\.sh|lane[A-Za-z0-9]*\.sh|/q[0-9]+b?\.sh|go\.sh|run\.sh|p61\.sh|final[0-9]*\.sh" | grep -av "grep\|控え\|watchdog\|recover/cmd/" | awk '$3>60{print $2, $1, $3}' | sort -u -k1,1 | while read pg pid et; do
    [ "$pg" = "731" ] && continue
    if ps -eo pgid,cmd | awk -v g=$pg '$1==g' | grep -aqE "build\.py|headless-cli\.mjs|inputs_protect|build_variant"; then continue; fi
    echo "$(date +%T) kill2 pgid $pg :: $(ps -eo pgid,cmd | awk -v g=$pg '$1==g' | cut -c1-160 | tr '\n' ' ')" >> $R/watchdog.log
    /bin/kill -TERM -- -$pg 2>/dev/null
  done
  sleep 10
done
