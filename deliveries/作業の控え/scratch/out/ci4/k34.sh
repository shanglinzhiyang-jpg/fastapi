#!/bin/bash
# CI4 第1段 K-3・K-4・P-3：headless151c（O57zc2）と headless145（O57z2）、本物の記録（2004 巨人、守られた入力）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/ci4; SV=../work/ci4/in/real_2004_G_O57wa.json
node inputs_protect.js check > $O/k34_inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
for HD in headless151c headless145; do timeout 1800 bash heavy.sh hl node ci4_k34.js k4 ../$HD $SV $O/k4_$HD.json > $O/k4_$HD.log 2>&1; echo "EXIT k4 $HD $?"; done
timeout 3600 bash heavy.sh hl node ci4_k34.js k3 ../headless151c $SV $O/k3.json > $O/k3.log 2>&1; echo "EXIT k3 $?"
node ci4_k34.js cmp $O/k34.json $O/k4_headless151c.json $O/k4_headless145.json $O/k3.json > $O/k34_cmp.log 2>&1; echo "EXIT k34cmp $?"; grep SUMMARY $O/k34_cmp.log
echo K34_DONE $(date +%T)
