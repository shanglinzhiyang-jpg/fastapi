cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/csr
H=../../headless173l; rm -f res/CAL5
node cal.js $H 11 2004 G on res/c5_11.json - 2 66 0.6 0 16 > res/c5_11.txt 2>&1 &
node cal.js $H 23 2010 G on res/c5_23.json - 2 66 0.6 0 16 > res/c5_23.txt 2>&1 &
wait; echo done > res/CAL5
