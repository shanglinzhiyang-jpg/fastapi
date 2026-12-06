kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cp $S/harness/heavy.sh $S/work/s3/heavy.v21.bak; python3 - <<'EOF'
p='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness/heavy.sh'
s=open(p,encoding='utf-8').read()
s=s.replace("""# 決まり（この機械""","""# 版2.2（2026-12-06 15:00）：版2.1 の2つの不具合を直した。
#   (1) ブラウザの数：chrome-headless-shell の「--headless」を含むプロセスを数えていたが、1つのブラウザに6つ（zygote・gpu・utility・renderer）あり、
#       ブラウザ1つで 6 と数えて、ほかの重い試験がすべて止まった。→ 本体（--type= の無いもの）だけ数える。
#   (2) 同じ種類の、道具を通したもの（印）と通さないもの（名前）を max でまとめていたので、hl を道具で1つ・道具の外で1つ動かすと 1 と数えた。
#       → 名前で数えるときは、先祖に heavy.sh があるもの（印で数え済み）を除き、印の数に足す。
# 決まり（この機械""")
old_pc=s[s.index('pc() {'):s.index('cnt() {')]
new_pc='''# 名前で数える：先祖（5代まで）に heavy.sh があるもの（道具を通したもの＝印で数え済み）を除く
outside() { local n=0 p q i; for p in $(pgrep -f "$1" 2>/dev/null); do q=$p; i=0; local inh=0
    while [ $i -lt 5 ]; do q=$(awk '{print $4}' /proc/$q/stat 2>/dev/null); [ -z "$q" ] || [ "$q" -le 1 ] && break
      if tr '\\0' ' ' < /proc/$q/cmdline 2>/dev/null | grep -q 'heavy\\.sh'; then inh=1; break; fi; i=$((i+1)); done
    [ $inh = 0 ] && n=$((n+1)); done; echo $n; }
pc() { outside "$1"; }
'''
s=s.replace(old_pc,new_pc)
s=s.replace("""  browser) pc 'chrome-headless-shell\\.real --.*--headless' ;;   # ブラウザ本体（1つのブラウザに1つ）""","""  browser) local n=0 p; for p in $(pgrep -f 'chrome-headless-shell\\.real' 2>/dev/null); do tr '\\0' ' ' < /proc/$p/cmdline 2>/dev/null | grep -q -- '--type=' && continue; q=$p; i=0; inh=0
      while [ $i -lt 6 ]; do q=$(awk '{print $4}' /proc/$q/stat 2>/dev/null); [ -z "$q" ] || [ "$q" -le 1 ] && break; if tr '\\0' ' ' < /proc/$q/cmdline 2>/dev/null | grep -q 'heavy\\.sh'; then inh=1; break; fi; i=$((i+1)); done
      [ $inh = 0 ] && n=$((n+1)); done; echo $n ;;   # ブラウザ本体（--type= の無いもの。1つのブラウザに1つ）で、heavy.sh を通さずに起こしたもの""")
s=s.replace("""n_of() { local a b; a=$(alive $1); b=$(cnt $1); [ "$b" -gt "$a" ] && echo $b || echo $a; }""","""n_of() { echo $(( $(alive $1) + $(cnt $1) )); }   # 印（道具を通したもの）＋道具の外のもの""")
open(p+'.new','w',encoding='utf-8').write(s)
EOF
bash -n $S/harness/heavy.sh.new && grep -n 'n_of()\|outside()\|browser)' $S/harness/heavy.sh.new | cut -c1-160