#!/bin/bash
# 176j の確かめ：引数 B なら B（版 2）を 1 本、C なら C を 1 本のあと開発用の種（res10/devj.txt）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/camp; mkdir -p res10 t10; V=$1
if [ "$V" = B ]; then rm -rf t10/Bj; node --expose-gc --max-old-space-size=2096 probe/run.js $S/headless176j saves/T2000_0430.json spec/B.json t10/Bj res10/Bj.json > res10/Bj.log 2>&1; echo "$(date -u +%H:%M:%S) Bj $(tail -c 300 res10/Bj.log)" >> res10/devj.log; exit 0; fi
if [ "$V" = C ]; then rm -rf t10/Cj; node --expose-gc --max-old-space-size=2096 probe/run.js $S/headless176j saves/T2000_0430.json spec/C.json t10/Cj res10/Cj.json > res10/Cj.log 2>&1; echo "$(date -u +%H:%M:%S) Cj $(tail -c 300 res10/Cj.log)" >> res10/devj.log; fi
bash probe/q10.sh res10/devj.txt res10/devj.log
