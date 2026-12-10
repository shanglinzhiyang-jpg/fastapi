S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/work/dsd
for y in 2008 2010 2000; do timeout 3000 nice -n 10 node dsd_hl.js $S/headless173c 7 $y on dsd_${y}_on.json 2>&1 | tail -1 | cut -c1-1200; done
timeout 3000 nice -n 10 node dsd_hl.js $S/headless173c 7 2006 on dsd_2006_on.json 2>&1 | tail -1 | cut -c1-600
timeout 3000 nice -n 10 node dsd_hl.js $S/headless173c 7 2004 off dsd_2004_off.json 2>&1 | tail -1 | cut -c1-600
for m in "2004 off" "2006 on"; do set -- $m; timeout 1800 nice -n 10 node offeq.js $S/headless173c $1 $2 2>&1 | tail -1; timeout 1800 nice -n 10 node offeq.js $S/headless173b $1 $2 2>&1 | tail -1; done
timeout 7200 nice -n 10 node ../ibb/same_hl_ibb.js $S/headless173c $S/headless173b 2>&1 | grep -v "^\[" | tail -6
echo DSD_ALL_DONE
