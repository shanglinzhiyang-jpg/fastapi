cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/bass
timeout 1200 node bass_hl.js /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/headless173p 1 1987 21 user > r_1987_user.json 2>&1
timeout 1200 node bass_hl.js /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/headless173p 1 1995 22 cpu > r_1995_cpu.json 2>&1
BOFF=1 timeout 1200 node bass_hl.js /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/headless173p 1 1987 21 user > r_1987_user_off.json 2>&1
echo DONE > run1.done
