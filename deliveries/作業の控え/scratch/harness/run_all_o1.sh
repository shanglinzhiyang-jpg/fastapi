#!/bin/bash
# Full suite on the O1 build. ./run_all_o1.sh <outdir>
H=../out/dot-npb.O1.html; O=$1; mkdir -p $O
(node off_p1b.js $H ../cache/o1b_md100.json $O/p1b.json > $O/p1b.log 2>&1) &
(node off_p1c.js $H ../cache/o1b_md100.json $O/p1c.json > $O/p1c.log 2>&1) &
(timeout 1200 node off_p1d.js $H ../cache/o1d_md76.json $O/p1d.json > $O/p1d.log 2>&1) &
(node off_p1a.js $H ../cache/o1_md105.json $O/p1a.json > $O/p1a.log 2>&1) &
(node off_p0.js $H $O/off_p0.json > $O/off_p0.log 2>&1) &
(node scen_p0.js $H $O/scen_p0.json ../out/dot-npb.BASE.html > $O/scen_p0.log 2>&1) &
wait
(node fd_scen.js $H $O/fd_scen.json $O ../build > $O/fd_scen.log 2>&1) &
(node ui_test.js $H $O > $O/ui.log 2>&1) &
(node off_compat1.js ../out/dot-npb.O0.html $H > $O/compat.log 2>&1) &
(node off_flow1.js $H ../cache/o1_md105.json $O/flow1.json > $O/flow1.log 2>&1) &
(node off_flow1b.js $H ../cache/o1b_md100.json $O/flow1b.json $O > $O/flow1b.log 2>&1) &
(node off_flow1c.js $H ../cache/o1b_md100.json $O/flow1c.json $O > $O/flow1c.log 2>&1) &
(node off_p1c_ovs.js $H ../cache/o1b_md100.json $O/ovs.json > $O/ovs.log 2>&1) &
(node off_flow1d.js $H ../cache/o1d_md76.json $O/flow1d.json $O > $O/flow1d.log 2>&1) &
wait
for t in il_p0 il_p1 il_p2 il_p3; do (node $t.js $H $O/$t.json > $O/$t.log 2>&1) & done
(node off_p0.js $H $O/off_p0_2.json > $O/off_p0_2.log 2>&1) &
wait
{
echo "P1d: $(grep -o '^[A-Za-z0-9-]* [A-Z]*' $O/p1d.log | tr '\n' ' ')"
echo "P1c: $(grep -o '^[A-Za-z0-9-]* [A-Z]*' $O/p1c.log | tr '\n' ' ')"
echo "P1b: $(grep -o '^[A-Za-z0-9-]* [A-Z]*' $O/p1b.log | grep -v '^bid' | tr '\n' ' ')"
echo "P1a: $(grep -o '^[A-Za-z0-9-]* [A-Z]*' $O/p1a.log | grep -v '^setup' | tr '\n' ' ')"
echo "P0#1: $(grep -o '^[A-Za-z0-9-]* [A-Z]*' $O/off_p0.log | tr '\n' ' ') $(grep 'OFF-REAL' $O/off_p0.log | grep -o '"err":\[[^]]*\]')"
echo "P0#2: $(grep -o '^[A-Za-z0-9-]* [A-Z]*' $O/off_p0_2.log | tr '\n' ' ') $(grep 'OFF-REAL' $O/off_p0_2.log | grep -o '"err":\[[^]]*\]')"
echo "scen: $(grep -c ' PASS ' $O/scen_p0.log) pass; $(grep -v ' PASS ' $O/scen_p0.log | cut -c1-40 | tr '\n' '|')"
echo "fd: $(grep -c ' PASS ' $O/fd_scen.log) pass"
echo "il: $(cat $O/il_p*.log | grep -c ' PASS ') pass, $(cat $O/il_p*.log | grep -c ' FAIL ') fail"
node -e "const r=require('$O/ui_test.json'); console.log('ui visited', r.walk.visited, 'errs', JSON.stringify(r.pageErrors))"
echo "compat: $(cut -c1-15 $O/compat.log)  flow1: $(cut -c1-5 $O/flow1.log)  flow1b: $(cut -c1-5 $O/flow1b.log)  flow1c: $(cut -c1-5 $O/flow1c.log)  ovsFA: $(cut -c1-5 $O/ovs.log)  flow1d: $(cut -c1-5 $O/flow1d.log)"
} > $O/SUMMARY.txt
cat $O/SUMMARY.txt
