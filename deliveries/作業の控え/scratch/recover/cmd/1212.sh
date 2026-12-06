kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat > $S/out/ci4/memo.sh <<'EOF'
#!/bin/bash
# CI4 P-1 のメモの試験（ヘッドレス）：headless152c（O57zc3＝O57z3＋CI4＋メモ）。本物の記録（2004 巨人、守られた入力）と、新しい年の3モード（30試合）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/ci4; SV=../work/ci4/in/real_2004_G_O57wa.json
node inputs_protect.js check > $O/memo_inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
timeout 3600 bash heavy.sh hl node ci4_memo.js ../headless152c $O/memo_real.json --save $SV > $O/memo_real.log 2>&1; echo "EXIT memo_real $?"; grep SUMMARY $O/memo_real.log
for M in legacy shadow physics-v1; do timeout 3600 bash heavy.sh hl node ci4_memo.js ../headless152c $O/memo_$M.json --mode $M --games 30 > $O/memo_$M.log 2>&1; echo "EXIT memo_$M $?"; grep SUMMARY $O/memo_$M.log; done
echo MEMO_DONE $(date +%T)
EOF
(bash $S/out/ci4/memo.sh > $S/out/ci4/memo.out 2>&1 &); sleep 2; cat $S/out/ci4/memo.out; cat $S/tasks/b9awrg9ks.output 2>/dev/null | tail -3