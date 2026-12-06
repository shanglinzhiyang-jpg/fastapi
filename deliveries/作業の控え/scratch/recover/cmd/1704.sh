kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; cat >> out/r101z3/notes.txt <<'EOF'
- 20:1x CI4：計画 3.2 の C6-b（検査に通らない理由は印だけで、文を消さない・変えない）に試験が無かった。ci4_fix.js に C6-b を足した（検査で記録が変わらない、文面の球種を書きかえた行に text.slots の印が付き、検査の例と生中継の段に書きかえた文がそのまま出る）。基準は変えていない。ci4_final.sh の fix はまだ始まっていないので、この版で動く。
- 20:00 heavy.sh：zh_a3 が shadow の途中（19:07 開始、legacy に約 40 分）。M5 の先着順のため、zh が終わるまで全部が待つ（設計どおり。優先の旗は使わない）。
EOF
echo ok