cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/hyr; H=../../headless173n; rm -f res/R2
node hyr_hl.js $H 1996 on res/n1996_on.json 31 > res/n1996_on.txt 2>&1 &
node hyr_hl.js $H 2000 on res/n2000_on.json 32 > res/n2000_on.txt 2>&1 &
node hyr_hl.js $H 1996 off res/n1996_off.json 31 > res/n1996_off.txt 2>&1 &
node hyr_hl.js $H 1987 on res/n1987_on.json 33 > res/n1987_on.txt 2>&1 &
wait
node hyr_hl.js $H 2000 off res/n2000_off.json 32 > res/n2000_off.txt 2>&1 &
node hyr_hl.js ../../headless173l 1996 on res/l1996_on.json 31 > res/l1996_on.txt 2>&1 &
cd ../csr
node eq.js ../../headless173n 51 2004 G off > res/eq_n_51.txt 2>&1 &
node eq.js ../../headless173n 52 2004 S off physics-v1 > res/eq_n_52p.txt 2>&1 &
wait
HOFF=1 node eq.js ../../headless173n 61 1996 G off > res/eq_n_61_1996hoff.txt 2>&1 &
node eq.js ../../headless173l 61 1996 G none > res/eq_l_61_1996.txt 2>&1 &
node eq.js ../../headless173n 11 2004 G on > res/eq_n_11on.txt 2>&1 &
wait
echo done > ../hyr/res/R2
