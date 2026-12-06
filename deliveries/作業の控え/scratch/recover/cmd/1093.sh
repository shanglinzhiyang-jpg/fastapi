kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat >> $S/out/r101z3/notes.txt <<'EOF'
- 16:13 s3_shots（laneB2）が EXIT 124：timeout 2400 秒が heavy.sh の順番待ち（1394 秒）も数えていて、撮影の途中で切れた（Target page closed）。
  試験の進め方の誤り（試験の不合格ではない）。最終版でやりなおす。以後の lane は timeout を「待ち＋実行」に足りる長さにする。
EOF
sed -n 1,12p $S/work/ci4/src/aud_ci4.js | cut -c1-200; grep -n "function ci4Lazy" -A6 $S/work/ci4/src/aud_ci4.js | cut -c1-400