cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/bass
BOFF=1 timeout 1200 node bass_hl.js /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/headless173p 1 1987 21 user > r_1987_user_off.json 2>&1
timeout 1500 node bass_hl.js /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/headless173p 1 2000 23 user physics-v1 > r_2000_user_phys.json 2>&1
for a in "0 61 2004 G" "1 61 2004 G" "0 62 1987 G" "1 62 1987 G off"; do timeout 1200 node eq_b.js /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/headless173p $a; done > eq.txt 2>&1
timeout 1200 node bass_hl.js /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/headless173p 1 2000 24 cpu > r_2000_cpu.json 2>&1
echo DONE > run2.done
