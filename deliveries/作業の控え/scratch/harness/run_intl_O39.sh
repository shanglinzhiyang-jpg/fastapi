#!/bin/bash
cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness; H=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/dot-npb.O39.html; O=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/o39intl
for k in A B C D; do (s=$(date +%s); timeout 7200 node off_intl1.js $H $O/intl_$k.json $O $k > $O/intl_$k.log 2>&1; echo "$k exit=$? $(( $(date +%s)-s ))s" >> $O/times.txt) & done; wait
echo "INTL: $(cat $O/intl_*.log 2>/dev/null | grep -o "^[A-Za-z0-9-]* [A-Z]*" | tr "\n" " ")" > $O/SUMMARY.txt
