#!/bin/bash
# 納品131：進み具合を短く出す
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/c131
echo "$(date -u +%H:%M) final: left $(wc -l < r8/finalq.txt) done $(ls r8/*_[A-G].json 2>/dev/null | wc -l) | jobs left $(wc -l < r9/jobs.txt) | load $(cut -d' ' -f1 /proc/loadavg)"
pgrep -fa "probe/run3.js|dur4.js|pr_run.js|inj.js|camp/probe/run.js|e_run.js" | grep -v "bash -c" | grep -o "r[0-9]/[^ ]*\.json\|dur[0-9]*\|pr_run\|e_run" | sort -u | tr '\n' ' '; echo
tail -1 r9/dur1024.log 2>/dev/null | grep -o '"tries":[0-9]*\|"rssMB":[0-9.]*\|"heapMB":[0-9.]*' | tr '\n' ' '; echo
