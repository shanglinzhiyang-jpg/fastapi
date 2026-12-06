kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; cat > out/ci4/ci4_k6.sh <<'EOF'
#!/bin/bash
# CI4 第1段 K-6（2026-12-06 20:15）：回帰の試験。比べる相手は CI4 なしの O57z3・headless146（S3 の最終版。r101f で回帰を通した版）。
#  O57zc3 は O57z3 に CI4 のモジュール（読むだけ）とメモを足しただけ（k5：追加行だけ・消した行 0）。そこで r101f と同じ形で：
#  (1) same_hl：ヘッドレスのふだんの動き（全命令の結果・セーブ）が headless146 と同じ（SAME-ALL）
#  (2) eq10：ブラウザとヘッドレスが 10 日同じ（O57zc3・headless152c）
#  ほかの回帰の試験は r101f（O57z3）の結果を使う（K-1・K-2 で CI4 あり／なしが同じことを別に確かめる）。報告に書く。優先なし（先着順）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/ci4/f
node inputs_protect.js check > $O/k6_inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $O/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -aE '^SUMMARY|SAME-ALL' $O/$n.log | tail -1; }
run hl k6_same_hl 5400 node /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/recover/fakerepo/.claude/skills/dot-npb-design/scripts/same_hl.js ../headless152c ../headless146
run browser k6_eq10 3000 node off_hl_equiv.js $S/out/dot-npb.O57zc3.html $S/headless152c $S/work/eq44/start.json 10 $O/k6_eq10.json 7
echo "CI4_K6_DONE $(date +%T)"
EOF
chmod +x out/ci4/ci4_k6.sh; ls out/dot-npb.O57zc3.html headless152c/headless-api.js work/eq44/start.json && cd out/ci4 && setsid nohup bash ci4_k6.sh > ci4_k6.out 2>&1 < /dev/null & sleep 2; cat $S/out/ci4/ci4_k6.out