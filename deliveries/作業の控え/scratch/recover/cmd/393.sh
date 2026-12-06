kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat >> $S/work/s1/NOTES_S1_RUNS.md <<'EOF'

## 2026-12-06 zh_a（headless141a・S1A）がメモリ不足で止まった
- zh_a は legacy の部分（Z-2〜Z-6・Z-11 の legacy・25 項目）を終えたあと、shadow の Z-4 の途中で EXIT 137（SIGKILL。メモリ不足で OS に止められた）。
- 原因：zh 2本（約 6GB ずつ）が走っている間に、修正版 S2 のブラウザの試験（Chromium 約 2〜3GB）とヘッドレスの試験を同時に走らせた（私の段取りの誤り）。
- 対処：止まる前の記録は zh_a.killed.log・zh_a.killed.json に残した。shadow・physics-v1 だけを zh_a2 として走らせなおす（legacy の結果は zh_a のものを使う）。zh が 2 本走っている間はブラウザを動かさない。
EOF
echo ok