#!/bin/bash
# mode_restore_before2：timeout（待ちの時間もふくめて 5400 秒）を外したので、終わりを見て記録する（2026-12-06 17:00）
tail --pid=31122 -f /dev/null
echo "MRB2_END $(date +%T)" >> /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101z3/laneB5.out; grep -E '^SUMMARY' /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101z3/mode_restore_before2.log | tail -1 >> /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101z3/laneB5.out; echo "EXIT mode_restore_before2(no-timeout) end" >> /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r101z3/laneB5.out
