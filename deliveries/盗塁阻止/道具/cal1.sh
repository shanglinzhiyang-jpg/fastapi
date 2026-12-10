cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/csr
H=../../headless173l
for a in "11 2004 G" "23 2010 G"; do set -- $a
 node cal.js $H $1 $2 $3 base res/c_$1_base.json > res/c_$1_base.txt 2>&1
 node cal.js $H $1 $2 $3 on res/c_$1_on.json > res/c_$1_on.txt 2>&1
done; echo done > res/CAL1
