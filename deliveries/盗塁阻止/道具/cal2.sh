cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/csr
H=../../headless173l; rm -f res/CAL2
for a in "11 2004 G" "23 2010 G"; do set -- $a
 node cal.js $H $1 $2 $3 on res/c2_$1_on.json > res/c2_$1_on.txt 2>&1
done; echo done > res/CAL2
