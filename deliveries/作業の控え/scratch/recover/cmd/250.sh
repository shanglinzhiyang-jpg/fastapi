kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; DRPID=$(pgrep -f "for v in 140 141b" | head -1); echo drpid=$DRPID; cat > ../work/s1/q2.sh <<EOF
#!/bin/bash
cd $S/harness
while kill -0 $DRPID 2>/dev/null; do sleep 20; done
T=../work/s1/t
timeout 3600 node s1_z7.js ../headless141a \$T/base_leg/cur.json \$T/z7_a \$T/z7_a.json 2 > \$T/z7_a.log 2>&1; echo EXIT \$? >> \$T/z7_a.log
for v in 141a 141; do timeout 5400 node s1_dr.js ../headless\$v \$T/base_leg/cur.json \$T/dr_\$v \$T/dr_\$v.json 2 > \$T/dr_\$v.log 2>&1; echo EXIT \$? >> \$T/dr_\$v.log; done
for m in sh ph; do timeout 5400 node s1_dr.js ../headless141 \$T/base_\$m/cur.json \$T/dr_141_\$m \$T/dr_141_\$m.json 2 > \$T/dr_141_\$m.log 2>&1; echo EXIT \$? >> \$T/dr_141_\$m.log; done
timeout 3600 node s1_z7.js ../headless141 \$T/base_ph/cur.json \$T/z7_ph \$T/z7_ph.json 2 > \$T/z7_ph.log 2>&1; echo EXIT \$? >> \$T/z7_ph.log
echo done > \$T/q2.done
EOF
chmod +x ../work/s1/q2.sh; nohup ../work/s1/q2.sh > ../work/s1/q2.out 2>&1 & echo queued