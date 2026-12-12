#!/bin/bash
# 開発用の列（devq）の 3 本が終わるのを待ってから、判定の列（mainq）を 3 本で始める
cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/camp
until [ $(grep -c WORKER_DONE res10/devq.log) -ge 3 ]; do sleep 10; done
echo "$(date -u +%H:%M:%S) main start" >> res11/main.log
for i in 1 2 3; do (setsid nohup bash probe/q10.sh res11/mainq.txt res11/main.log >/dev/null 2>&1 &); sleep 1; done
