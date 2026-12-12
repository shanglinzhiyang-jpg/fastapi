#!/bin/bash
# 列 B が crbuf_loss を終えたら、列 B を止める（残りは列 C が流す）。止めるのは列 B の bash（5410）とその子だけ
cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/camp
until grep -q " B crbuf_loss" res9/final_queue9.log; do sleep 3; done
kill -STOP 5410 2>/dev/null; pkill -P 5410 2>/dev/null; sleep 1; kill -9 5410 2>/dev/null
echo "$(date -u +%H:%M:%S) B stopped after crbuf_loss (残り cp_sweep・D1k・m8・same_hl は列 C)" >> res9/final_queue9.log
