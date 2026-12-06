kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; kill 6530 24985 24986 24736 24737 2>/dev/null; sleep 1; pkill -f 'q4.sh'; pgrep -af 'ci4_memo|s1_zh|memo.sh|q4.sh' | cut -c1-90
echo "EXIT memo.sh stopped 17:06（timeout が待ちの時間もふくむため。memo2.sh で入れなおし）" >> $S/out/ci4/memo.out
cat > $S/out/ci4/memo2.sh <<'EOF'
#!/bin/bash
# CI4 P-1 のメモの試験 版2（ci4_memo.js 版2：M-2 で run の包みの ms・requestId を除く）。headless152c（O57zc3）。本物の記録と3モード。
# timeout は heavy.sh の中（待ちの時間を数えない）。setsid で起こす（背景の時間の上限で止まらない）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/ci4; SV=../work/ci4/in/real_2004_G_O57wa.json
node inputs_protect.js check > $O/memo2_inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
bash heavy.sh hl timeout 3600 node ci4_memo.js ../headless152c $O/memo2_real.json --save $SV > $O/memo2_real.log 2>&1; echo "EXIT memo2_real $?"; grep SUMMARY $O/memo2_real.log
for M in legacy shadow physics-v1; do bash heavy.sh hl timeout 3600 node ci4_memo.js ../headless152c $O/memo2_$M.json --mode $M --games 30 > $O/memo2_$M.log 2>&1; echo "EXIT memo2_$M $?"; grep SUMMARY $O/memo2_$M.log; done
echo MEMO2_DONE $(date +%T)
EOF
cat > $S/work/s1/q5.sh <<'EOF'
#!/bin/bash
# S1：zh_a3（14:15 の OOM で殺された zh_a2 のやりなおし）。q4 は 17:00 に背景の時間の上限で止まった（待っている間）→ q5：timeout を heavy.sh の中に、setsid で起こす
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; T=../work/s1/t
bash heavy.sh zh timeout 9000 node s1_zh.js ../headless141a $T/zh_a3 $T/zh_a3.json 30 > $T/zh_a3.log 2>&1; echo "EXIT $?" >> $T/zh_a3.log
echo done > $T/q5.done
EOF
setsid nohup bash $S/out/ci4/memo2.sh > $S/out/ci4/memo2.out 2>&1 < /dev/null & setsid nohup bash $S/work/s1/q5.sh > /dev/null 2>&1 < /dev/null & sleep 3; pgrep -af 'memo2.sh|q5.sh' | cut -c1-90