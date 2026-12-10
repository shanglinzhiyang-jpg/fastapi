cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
R=work/lnp/res; H=headless173l
node work/lnp/lnp_hl.js $H 11 2004 G S on $R/g2004_on.json > $R/g2004_on.txt 2>&1
node work/lnp/lnp_hl.js $H 11 2004 G S off $R/g2004_off.json > $R/g2004_off.txt 2>&1
node work/lnp/lnp_hl.js $H 11 2004 G G on $R/g2004_user.json > $R/g2004_user.txt 2>&1
node work/lnp/lnp_hl.js $H 12 1985 T G on $R/t1985_on.json > $R/t1985_on.txt 2>&1
node work/lnp/lnp_hl.js $H 13 1987 T G on $R/t1987_on.json > $R/t1987_on.txt 2>&1
node work/lnp/lnp_hl.js $H 12 1985 T T on $R/t1985_user.json > $R/t1985_user.txt 2>&1
node work/lnp/lnp_hl.js $H 14 2004 G S on $R/g2004_phys.json physics-v1 > $R/g2004_phys.txt 2>&1
node work/lnp/lnp_hl.js headless173i 11 2004 G S on $R/g2004_base173i.json > $R/g2004_base173i.txt 2>&1
node work/lnp/lnp_unit.js $H $R/unit.json > $R/unit.txt 2>&1
echo done > $R/DONE
