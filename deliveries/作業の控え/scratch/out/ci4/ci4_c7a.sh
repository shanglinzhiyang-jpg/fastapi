#!/bin/bash
# CI4 第1段（ヘッドレスの列）：U-2 の結論 fix を受けて、CI4 が持ちこんだ3点を直した O57zc7・headless152g（O57z4＋CI4）で測りなおす（2026-12-07 06:02。O57zc5 の列は F3 の作りなおしのため 05:57 に止めた。O57zc6 は分析タブの検査だけで、表の左の列を直すため作りなおした）。
# 直したのは画面だけ（球跡タブの配球の段の左右と「前の打席」の行、辞書の欄の undefined、分析タブの表の折り返し）。集計・検査・メモの処理（core・memo）は O57zc4 と同じ。
# 計画 §4（作りなおしたら K-1〜K-3 を出す版でやりなおす）に加え、台帳の版を1つにそろえるため、C1〜C6・K-4・K-6・P-1（メモ）・P-3 も出す版で測りなおす。
# CI4 なし（headless147）の側は、同じ版・同じ道具・同じ引数の g/ の結果を使う（K-1・K-4）。基準は計画のまま。優先なし（先着順）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; F=$S/out/ci4/f; G=$S/out/ci4/g; H=$S/out/ci4/j; SV=../work/ci4/in/real_2004_G_O57wa.json; SV2=../out/r98/p61/three/s0.browser.json
node inputs_protect.js check > $H/inputs_a.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -aE '^SUMMARY|SAME-ALL' $H/$n.log | tail -1; }
run hl quick 3600 node ci4_quick.js ../headless152g $SV $H/quick.json
run hl fix 3600 node ci4_fix.js ../headless152g $SV $H/fix.json
run hl k3 3600 node ci4_k34.js k3 ../headless152g $SV $H/k3.json
node ci4_k34.js cmp $H/k34.json $F/k4_152c.json $F/k4_146.json $H/k3.json > $H/k34_cmp.log 2>&1; echo "EXIT k34cmp $?"; grep SUMMARY $H/k34_cmp.log
L=""; for M in legacy shadow physics-v1; do run hl k1_${M}_headless152g 5400 node ci4_k1.js one ../headless152g $M $H/k1_${M}_headless152g.json; L="$L $H/k1_${M}_headless152g.json $G/k1_${M}_headless147.json"; done
node ci4_k1.js cmp $H/k1.json $L > $H/k1_cmp.log 2>&1; echo "EXIT k1cmp $?"; grep SUMMARY $H/k1_cmp.log
run hl k6_same_hl 5400 node /home/user/fastapi/.claude/skills/dot-npb-design/scripts/same_hl.js ../headless152g ../headless147
L=""; for M in legacy shadow physics-v1; do run hl k4v3_${M}_headless152g 2400 node ci4_k4v3.js run ../headless152g $SV2 $M $H/k4v3_${M}_headless152g.json 3; L="$L $H/k4v3_${M}_headless152g.json $G/k4v3_${M}_headless147.json"; done
node ci4_k4v3.js cmp $H/k4v3.json $L > $H/k4v3_cmp.log 2>&1; echo "EXIT k4v3cmp $?"; grep SUMMARY $H/k4v3_cmp.log
run hl p3 1800 node ci4_p3.js ../headless152g $SV $H/p3.json
run hl memo2_real 3600 node ci4_memo.js ../headless152g $H/memo2_real.json --save $SV
for M in legacy shadow physics-v1; do run hl memo2_$M 3600 node ci4_memo.js ../headless152g $H/memo2_$M.json --mode $M --games 30; done
echo "CI4_C5A_DONE $(date +%T)"
