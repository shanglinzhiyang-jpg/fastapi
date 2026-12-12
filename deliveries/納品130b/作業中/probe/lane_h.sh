#!/bin/bash
# 176h・176i の確かめ：列 1・2 は C（版 2）を 1 本ずつ、そのあと全部の列で開発用の種（res10/devh.txt）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/camp; mkdir -p res10 t10; V=$1
if [ -n "$V" ]; then rm -rf t10/C$V; node --expose-gc --max-old-space-size=2096 probe/run.js $S/headless176$V saves/T2000_0430.json spec/C.json t10/C$V res10/C$V.json > res10/C$V.log 2>&1; echo "$(date -u +%H:%M:%S) C$V $(tail -c 300 res10/C$V.log)" >> res10/devh.log; fi
bash probe/q10.sh res10/devh.txt res10/devh.log
