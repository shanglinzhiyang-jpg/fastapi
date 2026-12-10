cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/csr
H=../../headless173l; rm -f res/CAL4
node cal.js $H 11 2004 G on res/c4_11.json > res/c4_11.txt 2>&1 &
node cal.js $H 23 2010 G on res/c4_23.json > res/c4_23.txt 2>&1 &
wait; echo done > res/CAL4
