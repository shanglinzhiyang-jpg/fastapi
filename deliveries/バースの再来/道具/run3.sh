cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/bass
timeout 1500 node bass_hl.js /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/headless173p 1 2000 24 cpu > r_2000_cpu.json 2>&1; echo "rc=$?" >> r_2000_cpu.rc
timeout 1800 node bass_hl.js /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/headless173p 1 2000 23 user physics-v1 > r_2000_user_phys.json 2>&1; echo "rc=$?" >> r_2000_phys.rc
echo DONE > run3.done
