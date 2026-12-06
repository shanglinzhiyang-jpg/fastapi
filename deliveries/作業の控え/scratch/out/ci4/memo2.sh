#!/bin/bash
# CI4 P-1 のメモの試験 版2（ci4_memo.js 版2：M-2 で run の包みの ms・requestId を除く）。headless152c（O57zc3）。本物の記録と3モード。
# timeout は heavy.sh の中（待ちの時間を数えない）。setsid で起こす（背景の時間の上限で止まらない）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/ci4; SV=../work/ci4/in/real_2004_G_O57wa.json
node inputs_protect.js check > $O/memo2_inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
bash heavy.sh hl timeout 3600 node ci4_memo.js ../headless152c $O/memo2_real.json --save $SV > $O/memo2_real.log 2>&1; echo "EXIT memo2_real $?"; grep SUMMARY $O/memo2_real.log
for M in legacy shadow physics-v1; do bash heavy.sh hl timeout 3600 node ci4_memo.js ../headless152c $O/memo2_$M.json --mode $M --games 30 > $O/memo2_$M.log 2>&1; echo "EXIT memo2_$M $?"; grep SUMMARY $O/memo2_$M.log; done
echo MEMO2_DONE $(date +%T)
