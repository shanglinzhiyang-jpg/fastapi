# 版2.6 の fifo の判定だけを、いまの待ちの列で試す（印を作らない・始めない）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness
src=$(grep -E "^declare -A EST|^BUDGET=" heavy.sh.new; sed -n "/^alive()/,/^mem()/p;/^isb()/p;/^big()/p" heavy.sh.new)
eval "$src"; L=$S/locks
fifo2() { local f p c t u r nb; u=$(used); r=$(( u - $(big) )); nb=$(( $(n_of browser) + $(n_of bigbrowser) )); for f in $L/wait/*; do p=${f##*/}; read c t < "$f"; [ "$t" -lt $MYT ] || continue
    isb $cls && isb $c && [ $(( nb + 2 )) -gt 2 ] && { echo "  blocked by browser $p($c)"; return 1; }
    if [ $(( u + ${EST[$c]:-0} )) -le $BUDGET ]; then [ $(( u + ${EST[$cls]} + ${EST[$c]:-0} )) -le $BUDGET ] || { echo "  blocked(now) by $p($c)"; return 1; }
    else [ $(( r + ${EST[$cls]} + ${EST[$c]:-0} )) -le $BUDGET ] || { echo "  blocked(after) by $p($c)"; return 1; }; fi; done; return 0; }
echo "used=$(used) big=$(big)"
for f in $(for f in $L/wait/*; do echo "$(cut -d' ' -f2 $f) $f"; done | sort -n | cut -d' ' -f2); do read cls MYT < $f; echo "$(basename $f) $cls: $(fifo2 && echo WOULD-OVERTAKE || true)"; done
