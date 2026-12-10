cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/csr; rm -f res/EQ
node eq.js ../../headless173l 51 2004 G none > res/eq_l_51.txt 2>&1 &
node eq.js ../../headless173m 51 2004 G off > res/eq_m_51.txt 2>&1 &
node eq.js ../../headless173l 52 2004 S none physics-v1 > res/eq_l_52p.txt 2>&1 &
node eq.js ../../headless173m 52 2004 S off physics-v1 > res/eq_m_52p.txt 2>&1 &
wait
node eq.js ../../headless173m 11 2004 G on > res/eq_m_11on.txt 2>&1 &
node eq.js ../../headless173m 11 2004 G none > res/eq_m_11def.txt 2>&1 &
wait; echo done > res/EQ
