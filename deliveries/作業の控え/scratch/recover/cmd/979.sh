kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; cp heavy.sh heavy.v22.bak; python3 - <<'EOF'
p='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness/heavy.sh'
s=open(p,encoding='utf8').read()
s=s.replace("""# 決まり（この機械""","""# 版2.3（2026-12-06 15:35 の3回目の OOM のあと）：mode_restore.js（モードの復元の試験）のブラウザは、ページのヒープを 6 GB まで許す設定で、
#   実際にページ（renderer）が 6.8 GB まで増えて、cgroup のメモリ不足で殺された（Target crashed）。見積もり 2600 は小さすぎた。
#   → 種類 bigbrowser（見積もり 7000）を足し、M3 の「ブラウザ 2 つまで」に数える。browser で呼ばれても、コマンドが BIG_PAT に合うものは bigbrowser として数える。
#   （動いている heavy.sh を壊さないよう、このファイルは新しいファイルを作って mv で置きかえる）
# 決まり（この機械""")
s=s.replace("declare -A EST=([browser]=2600 [zh]=8600 [meas]=7200 [hl]=4000 [stat]=1200)","declare -A EST=([browser]=2600 [bigbrowser]=7000 [zh]=8600 [meas]=7200 [hl]=4000 [stat]=1200)\nBIG_PAT='mode_restore\\.js'\n[ \"$cls\" = browser ] && echo \"$*\" | grep -qE \"$BIG_PAT\" && cls=bigbrowser")
s=s.replace('[ -n "${EST[$cls]}" ] || { echo "heavy.sh: 種類は browser・zh・meas・hl・stat" >&2; exit 2; }','[ -n "${EST[$cls]}" ] || { echo "heavy.sh: 種類は browser・bigbrowser・zh・meas・hl・stat" >&2; exit 2; }')
s=s.replace("""  [ $cls = browser ] && [ "$(n_of browser)" -ge 2 ] && return 1""","""  { [ $cls = browser ] || [ $cls = bigbrowser ]; } && [ $(( $(n_of browser) + $(n_of bigbrowser) )) -ge 2 ] && return 1""")
s=s.replace("""esac; }
n_of()""","""  bigbrowser) echo 0 ;;   # 道具の外のブラウザは browser で数える
esac; }
n_of()""")
s=s.replace('browser $(n_of browser) zh','browser $(n_of browser) big $(n_of bigbrowser) zh')
open(p+'.new','w',encoding='utf8').write(s)
EOF
grep -n "cls=\$1\|declare -A\|BIG_PAT\|bigbrowser" heavy.sh.new | cut -c1-200; bash -n heavy.sh.new && chmod +x heavy.sh.new && mv heavy.sh.new heavy.sh && echo replaced