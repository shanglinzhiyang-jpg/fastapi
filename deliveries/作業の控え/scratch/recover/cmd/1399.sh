kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; O=$S/out/ci4; mkdir -p $O/f; cat > $O/ci4_final.sh <<'EOF'
#!/bin/bash
# CI4 第1段の納品する版での試験（2026-12-06 17:32）：O57zc3・headless152c（S3 の最終版 O57z3＋CI4＋メモ）と、CI4 なしの O57z3・headless146。
# 計画 4章「K-1〜K-3 は相対なので、どの版でも成り立つが、納品する版でやりなおす」。S3 の試験より後の順位（HEAVY_PRIO なし）。timeout は heavy.sh の中。setsid で起こす。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/ci4/f; SV=../work/ci4/in/real_2004_G_O57wa.json
node inputs_protect.js check > $O/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $O/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -aE '^SUMMARY' $O/$n.log | tail -1; }
# 本物の記録：quick（ヘッドレス）→ real（ブラウザ）、fixture
run hl quick 3600 node ci4_quick.js ../headless152c $SV $O/quick.json
run browser real 3600 node ci4_real.js ../out/dot-npb.O57zc3.html $SV $O/quick.json $O/real.json
run hl fix 3600 node ci4_fix.js ../headless152c $SV $O/fix.json
# K-3・K-4・P-3（ci4_k34 版2）
run hl k4_152c 3600 node ci4_k34.js k4 ../headless152c $SV $O/k4_152c.json
run hl k4_146 3600 node ci4_k34.js k4 ../headless146 $SV $O/k4_146.json
run hl k3 3600 node ci4_k34.js k3 ../headless152c $SV $O/k3.json
node ci4_k34.js cmp $O/k34.json $O/k4_152c.json $O/k4_146.json $O/k3.json > $O/k34_cmp.log 2>&1; echo "EXIT k34cmp $?"; grep SUMMARY $O/k34_cmp.log
# U-1・P-1（ブラウザ）
run browser ui 7200 node ci4_ui.js ../out/dot-npb.O57zc3.html $SV $O/ui.json $O/shots
# K-1：3モード × 1シーズン（種 31）
L=""; for M in legacy shadow physics-v1; do for HD in headless152c headless146; do run hl k1_${M}_$HD 5400 node ci4_k1.js one ../$HD $M $O/k1_${M}_$HD.json; done; L="$L $O/k1_${M}_headless152c.json $O/k1_${M}_headless146.json"; done
node ci4_k1.js cmp $O/k1.json $L > $O/k1_cmp.log 2>&1; echo "EXIT k1cmp $?"; grep SUMMARY $O/k1_cmp.log
echo "CI4_FINAL_DONE $(date +%T)"
EOF
chmod +x $O/ci4_final.sh; cd $S/harness; setsid nohup bash $O/ci4_final.sh > $O/ci4_final.out 2>&1 < /dev/null & sleep 2; cat $O/ci4_final.out