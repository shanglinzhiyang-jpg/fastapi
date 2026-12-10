cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; R=work/csr; H=headless173l
node $R/cs_hl.js $H 11 2004 G $R/base_2004_11_phys.json physics-v1 > $R/base_2004_11_phys.txt 2>&1 &
node $R/cs_hl.js $H 21 2015 G $R/base_2015_21.json > $R/base_2015_21.txt 2>&1 &
wait
node $R/cs_hl.js $H 22 2023 G $R/base_2023_22.json > $R/base_2023_22.txt 2>&1 &
node $R/cs_hl.js $H 23 2010 G $R/base_2010_23.json > $R/base_2010_23.txt 2>&1 &
wait; echo done > $R/B1DONE
