#!/bin/bash
# 開発の列（res10/devh）の 4 本が終わるのを待ってから、176h の判定の列（res13/mainq：種 1〜8 の 96 本、そのあと種 13〜16 の 48 本＝最後に足した見ていない種）を 3 本で始める
cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/camp
until [ $(grep -c WORKER_DONE res10/devh.log) -ge 4 ]; do sleep 10; done
echo "$(date -u +%H:%M:%S) main start" >> res13/main.log
for i in 1 2 3; do (setsid nohup bash probe/q10.sh res13/mainq.txt res13/main.log >/dev/null 2>&1 &); sleep 1; done
