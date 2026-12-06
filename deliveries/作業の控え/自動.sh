#!/bin/bash
# 控え.sh を 15 分ごとに呼ぶ。起動: setsid nohup bash 自動.sh > /tmp/hikae.auto.log 2>&1 < /dev/null &
D=$(dirname "$(readlink -f "$0")")
while true; do
  bash "$D/控え.sh" "作業の控え（自動・15分ごと）" 2>&1 | sed "s/^/$(date -u +%H:%M) /"
  sleep 900
done
