kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; cp -p heavy.sh bak_v3/heavy.sh.v2.3; python3 - <<'EOF'
p='heavy.sh'; s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(a[:50],s.count(a)); s=s.replace(a,b)
rep("# 決まり（この機械：4 CPU・16 GB。cgroup の上限も 16 GB）：",
"# 版2.4（2026-12-06 16:55）：大きい試験が待ち続ける（飢える）のを直した。モードの復元の試験（bigbrowser 7000）が 15:35 から、zh が 15:05 から、\n"
"#   小さいヘッドレスの試験（hl）が次々に枠を取るので 80 分以上始まらなかった。→ M5 を足した。\n"
"#   （動いている heavy.sh を壊さないよう、新しいファイルを作って mv で置きかえる。版2.3 のまま待っているものは、待ちの印を手で作って順番に入れる）\n"
"# 決まり（この機械：4 CPU・16 GB。cgroup の上限も 16 GB）：")
rep("#   M4 始める前に、空きメモリ（MemAvailable）が、始めるものの見積もり以上あること。\n",
"#   M4 始める前に、空きメモリ（MemAvailable）が、始めるものの見積もり以上あること。\n"
"#   M5 先に待ち始めたもの（$L/wait/<pid> に「種類 時刻」）を追い越さない。ただし、自分を始めても、先に待っているそれぞれが入る余地が残る\n"
"#      （いまの合計＋自分＋先のもの ≦ 上限。ブラウザどうしは、先のブラウザが待っていれば始めない）ときだけは先に始めてよい。\n")
rep("t0=$(date +%s); said=0\n",
"mkdir -p $L/wait; MYT=$(date +%s%N); echo \"$cls $MYT\" > $L/wait/$$\n"
"isb() { [ \"$1\" = browser ] || [ \"$1\" = bigbrowser ]; }\n"
"# M5：先に待っているものを追い越すか（追い越すなら 0 以外を返す）\n"
"fifo() { local f p c t u; u=$(used); for f in $L/wait/*; do [ -e \"$f\" ] || continue; p=${f##*/}; [ \"$p\" = $$ ] && continue\n"
"    if ! kill -0 \"$p\" 2>/dev/null || compgen -G \"$L/run/*.$p\" > /dev/null; then rm -f \"$f\"; continue; fi\n"
"    read c t < \"$f\" 2>/dev/null || continue; [ -n \"$t\" ] && [ \"$t\" -lt $MYT ] || continue\n"
"    isb $cls && isb $c && return 1\n"
"    [ $(( u + ${EST[$cls]} + ${EST[$c]:-0} )) -le $BUDGET ] || return 1; done; return 0; }\n"
"trap 'rm -f $L/wait/$$' EXIT\n"
"t0=$(date +%s); said=0\n")
rep("  if ok; then touch $L/run/$cls.$$; flock -u 9; exec 9>&-; break; fi",
    "  if ok && fifo; then touch $L/run/$cls.$$; rm -f $L/wait/$$; flock -u 9; exec 9>&-; break; fi")
rep("trap 'rm -f $L/run/$cls.$$' EXIT", "trap 'rm -f $L/run/$cls.$$ $L/wait/$$' EXIT")
open('heavy.sh.new','w',encoding='utf-8').write(s); print('OK')
EOF
bash -n heavy.sh.new && echo SYNTAX_OK; diff heavy.sh heavy.sh.new | head -40