cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/mem
: > r1/m9.txt
for m in legacy shadow; do for hd in headless173s headless173t; do timeout 1800 node --max-old-space-size=2096 t/m9.js /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/$hd saves/big.json $m >> r1/m9.txt 2>&1; done; done
timeout 900 node --max-old-space-size=2096 t/m6.js /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/headless173t saves/big.json r1/m6.json > r1/m6.out 2>&1
echo DONE > r1/m9m6.done
