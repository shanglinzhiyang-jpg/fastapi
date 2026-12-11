cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/mem
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; B=saves/big.json
: # v2
G="node --expose-gc --max-old-space-size=2096 t/gcdiag.js"
$G $S/headless173s $B 40 r2/gcd_old_1.json; $G $S/headless173u $B 40 r2/gcd_new_1.json; $G $S/headless173u $B 40 r2/gcd_new_2.json; $G $S/headless173s $B 40 r2/gcd_old_2.json
echo DONE > r2/gcd.done
