#!/bin/bash
# chain1 の ci4_fix.js（版1。終わっても閉じない）が SUMMARY を書いたら、20 秒待って閉じる（結果は書き終わっている）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; F=$S/out/ci4/fix1.log
for i in $(seq 1 720); do grep -q SUMMARY $F 2>/dev/null && break; grep -q '^ERR' $F 2>/dev/null && exit 0; sleep 5; done
sleep 20; P=$(pgrep -f '^node ci4_fix\.js ../headless150c'); [ -n "$P" ] && { echo "reap ci4_fix $P $(date +%T)"; kill $P; } || echo "ci4_fix exited by itself"
