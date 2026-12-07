#!/bin/bash
# CI4 第1段（ブラウザの列）：納品する版 O57zc4（O57z4＋CI4）で K-2（CI4 あり O57zc4・なし O57z4、ci4_final2.sh と同じ道具・同じ引数）、
# U-1・P-1（ci4_ui.js。前は O57zc3 で行う予定だったものを、納品する版で）、K-6 の eq10（O57zc4 と headless152d）。基準は計画のまま。優先なし（先着順）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; G=$S/out/ci4/g; SV=../work/ci4/in/real_2004_G_O57wa.json
node inputs_protect.js check > $G/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $G/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -aE '^SUMMARY|SAME-ALL' $G/$n.log | tail -1; }
run browser ui 7200 node ci4_ui.js ../out/dot-npb.O57zc4.html $SV $G/ui.json $G/shots
run browser k2 9000 node ci4_k2.js ../out/dot-npb.O57zc4.html ../out/dot-npb.O57z4.html ../out/r98/p61/three/s0.browser.json $G/k2.json 10 legacy,shadow,physics-v1 3
run browser k6_eq10 3000 node off_hl_equiv.js $S/out/dot-npb.O57zc4.html $S/headless152d $S/work/eq44/start.json 10 $G/k6_eq10.json 7
echo "CI4_S31B_DONE $(date +%T)"
