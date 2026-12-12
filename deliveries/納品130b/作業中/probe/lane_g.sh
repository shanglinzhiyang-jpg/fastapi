#!/bin/bash
# 176g の確かめ：C（版 2）を 1 本 → 開発用の種 12 本（1 本の列）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/camp; mkdir -p res10 t10
rm -rf t10/Cg; node --expose-gc --max-old-space-size=2096 probe/run.js $S/headless176g saves/T2000_0430.json spec/C.json t10/Cg res10/Cg.json > res10/Cg.log 2>&1; echo "$(date -u +%H:%M:%S) Cg $(tail -c 300 res10/Cg.log)" >> res10/devg.log
bash probe/q10.sh res10/devg.txt res10/devg.log
