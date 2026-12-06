kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; cp heavy.sh heavy.sh.v25.bak; python3 - <<'EOF'
p='heavy.sh'; s=open(p,encoding='utf8').read()
# 1) 版の説明を足す
old_hdr="# 決まり（この機械：4 CPU・16 GB。cgroup の上限も 16 GB）："
new_hdr="""# 版2.6（2026-12-06 20:10）：M5 の追い越しの条件を、待っている大きい試験を遅らせない範囲で広げた（埋め戻し）。
#   S1 の zh（8600）が走っている間、先頭で待つモードの復元（bigbrowser 7000）は zh が終わるまで入れない。版2.5 では「いまの合計＋自分＋先のもの ≦ 上限」
#   なので、後ろの小さい試験も全部待ち、75 分ほど何も動かなかった（メモリは 8 GB 以上空いていた）。
#   → 「いま動いているうちいちばん大きい見積もりのものが終わったとき、先のものが自分と一緒に入る」（合計−いちばん大きいもの＋自分＋先のもの ≦ 上限）なら追い越してよい。
#     ブラウザどうしは、いまのブラウザの数＋自分＋先のもの ≦ 2 のときだけ。メモリの決まり（M1〜M4：見積もり・上限 13500・空き・ブラウザ 2 つまで）は変えない。
#   この条件では、zh が走っている間に先に始められるのは1つだけ（2つ目は 15000 で上限を超える）で、zh が終われば先のものはすぐ入る。
#   （動いている heavy.sh を壊さないよう、新しいファイルを作って mv で置きかえる。待っている古い heavy.sh は版2.5 のまま）
# 決まり（この機械：4 CPU・16 GB。cgroup の上限も 16 GB）："""
assert s.count(old_hdr)==1; s=s.replace(old_hdr,new_hdr)
old_m5="""#   M5 先に待ち始めたもの（$L/wait/<pid> に「種類 時刻」）を追い越さない。ただし、自分を始めても、先に待っているそれぞれが入る余地が残る
#      （いまの合計＋自分＋先のもの ≦ 上限。ブラウザどうしは、先のブラウザが待っていれば始めない）ときだけは先に始めてよい。"""
new_m5="""#   M5 先に待ち始めたもの（$L/wait/<pid> に「種類 時刻」）を追い越さない。ただし、自分を始めても、先に待っているそれぞれが入る余地が残る
#      （版2.6：いまの合計−動いているうちいちばん大きい見積もり＋自分＋先のもの ≦ 上限。ブラウザどうしは、いまのブラウザの数＋自分＋先のもの ≦ 2）ときだけは先に始めてよい。"""
assert s.count(old_m5)==1; s=s.replace(old_m5,new_m5)
old_f="""fifo() { local f p c t u; u=$(used); for f in $L/wait/*; do [ -e "$f" ] || continue; p=${f##*/}; [ "$p" = $$ ] && continue
    if ! kill -0 "$p" 2>/dev/null || compgen -G "$L/run/*.$p" > /dev/null; then rm -f "$f"; continue; fi
    read c t < "$f" 2>/dev/null || continue; [ -n "$t" ] && [ "$t" -lt $MYT ] || continue
    isb $cls && isb $c && return 1
    [ $(( u + ${EST[$cls]} + ${EST[$c]:-0} )) -le $BUDGET ] || return 1; done; return 0; }"""
new_f="""# 版2.6：動いているうちいちばん大きい見積もり（それが終わったときに先のものが入れるかで見る）
big() { local m=0 k; for k in "${!EST[@]}"; do [ $(n_of $k) -gt 0 ] && [ ${EST[$k]} -gt $m ] && m=${EST[$k]}; done; echo $m; }
fifo() { local f p c t u r nb; u=$(used); r=$(( u - $(big) )); nb=$(( $(n_of browser) + $(n_of bigbrowser) )); for f in $L/wait/*; do [ -e "$f" ] || continue; p=${f##*/}; [ "$p" = $$ ] && continue
    if ! kill -0 "$p" 2>/dev/null || compgen -G "$L/run/*.$p" > /dev/null; then rm -f "$f"; continue; fi
    read c t < "$f" 2>/dev/null || continue; [ -n "$t" ] && [ "$t" -lt $MYT ] || continue
    isb $cls && isb $c && [ $(( nb + 2 )) -gt 2 ] && return 1
    [ $(( r + ${EST[$cls]} + ${EST[$c]:-0} )) -le $BUDGET ] || return 1; done; return 0; }"""
assert s.count(old_f)==1; s=s.replace(old_f,new_f)
open('heavy.sh.new','w',encoding='utf8').write(s)
EOF
bash -n heavy.sh.new && diff <(sed -n '/^fifo/,/^trap/p' heavy.sh) <(sed -n '/^big()/,/^trap/p' heavy.sh.new) | head -20