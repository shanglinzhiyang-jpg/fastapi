kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; python3 - <<'EOF'
p='heavy.sh.new'; s=open(p,encoding='utf8').read()
old="""    [ $(( r + ${EST[$cls]} + ${EST[$c]:-0} )) -le $BUDGET ] || return 1; done; return 0; }"""
new="""    # 先のものがいま入れるなら版2.5 の条件（いまの合計＋自分＋先のもの）。いま入れない（上限で待っている）ときだけ、いちばん大きいものが終わったときで見る
    if [ $(( u + ${EST[$c]:-0} )) -le $BUDGET ]; then [ $(( u + ${EST[$cls]} + ${EST[$c]:-0} )) -le $BUDGET ] || return 1
    else [ $(( r + ${EST[$cls]} + ${EST[$c]:-0} )) -le $BUDGET ] || return 1; fi; done; return 0; }"""
assert s.count(old)==1; s=s.replace(old,new)
s=s.replace("""#   → 「いま動いているうちいちばん大きい見積もりのものが終わったとき、先のものが自分と一緒に入る」（合計−いちばん大きいもの＋自分＋先のもの ≦ 上限）なら追い越してよい。""","""#   → 先のものが上限のためにいま入れないときだけ、「いま動いているうちいちばん大きい見積もりのものが終わったとき、先のものが自分と一緒に入る」
#     （合計−いちばん大きいもの＋自分＋先のもの ≦ 上限）なら追い越してよい。先のものがいま入れるときは版2.5 のまま（いまの合計＋自分＋先のもの ≦ 上限）。""")
s=s.replace("""#      （版2.6：いまの合計−動いているうちいちばん大きい見積もり＋自分＋先のもの ≦ 上限。""","""#      （版2.6：先のものが上限でいま入れないときは、いまの合計−動いているうちいちばん大きい見積もり＋自分＋先のもの ≦ 上限。入れるときは、いまの合計＋自分＋先のもの ≦ 上限。""")
open(p,'w',encoding='utf8').write(s)
EOF
bash -n heavy.sh.new && grep -n "版2.6" heavy.sh.new | cut -c1-120
# simulate decision: current state, me=hl
cat > /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/sim26.sh <<'EOF'
# 版2.6 の fifo の判定だけを、いまの待ちの列で試す（印を作らない・始めない）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness
src=$(sed -n '/^declare -A EST/,/^BUDGET=/p;/^alive()/,/^mem()/p;/^isb()/p;/^big()/,/^    else/p' heavy.sh.new)
eval "$src"; L=$S/locks
fifo2() { local f p c t u r nb; u=$(used); r=$(( u - $(big) )); nb=$(( $(n_of browser) + $(n_of bigbrowser) )); for f in $L/wait/*; do p=${f##*/}; read c t < "$f"; [ "$t" -lt $MYT ] || continue
    isb $cls && isb $c && [ $(( nb + 2 )) -gt 2 ] && { echo "  blocked by browser $p($c)"; return 1; }
    if [ $(( u + ${EST[$c]:-0} )) -le $BUDGET ]; then [ $(( u + ${EST[$cls]} + ${EST[$c]:-0} )) -le $BUDGET ] || { echo "  blocked(now) by $p($c)"; return 1; }
    else [ $(( r + ${EST[$cls]} + ${EST[$c]:-0} )) -le $BUDGET ] || { echo "  blocked(after) by $p($c)"; return 1; }; fi; done; return 0; }
echo "used=$(used) big=$(big)"
for f in $(for f in $L/wait/*; do echo "$(cut -d' ' -f2 $f) $f"; done | sort -n | cut -d' ' -f2); do read cls MYT < $f; echo "$(basename $f) $cls: $(fifo2 && echo WOULD-OVERTAKE || true)"; done
EOF
bash $S/work/sim26.sh 2>&1 | tail -15