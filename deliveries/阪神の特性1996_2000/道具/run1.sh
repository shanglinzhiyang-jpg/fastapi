cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/hyr; H=../../headless173m; M=tm_O53_99_zzzhyr.js; rm -f res/R1
node hyr_hl.js $H 1996 on res/i1996_on.json 31 $M > res/i1996_on.txt 2>&1 &
node hyr_hl.js $H 2000 on res/i2000_on.json 32 $M > res/i2000_on.txt 2>&1 &
node hyr_hl.js $H 1996 on res/b1996_on.json 31 > res/b1996_on.txt 2>&1 &
node hyr_hl.js $H 1987 on res/i1987_on.json 33 $M > res/i1987_on.txt 2>&1 &
wait; echo done > res/R1
