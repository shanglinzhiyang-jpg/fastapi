cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/csr
H=../../headless173l; rm -f res/CAL3
node cal.js $H 11 2004 G on res/c3A_11.json - 12 64 0.6 6 20 > res/c3A_11.txt 2>&1 &
node cal.js $H 23 2010 G on res/c3A_23.json - 12 64 0.6 6 20 > res/c3A_23.txt 2>&1 &
node cal.js $H 11 2004 G on res/c3B_11.json - 18 64 0.6 10 28 > res/c3B_11.txt 2>&1 &
node cal.js $H 23 2010 G on res/c3B_23.json - 18 64 0.6 10 28 > res/c3B_23.txt 2>&1 &
wait; echo done > res/CAL3
