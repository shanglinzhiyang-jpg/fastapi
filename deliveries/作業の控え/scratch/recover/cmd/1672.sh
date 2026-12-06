kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/recover/fakerepo/deliveries/試験基盤; python3 - <<'EOF'
p='試験の入力の保護と重い試験の制限.md'; t=open(p,encoding='utf-8').read()
a="## 5. まだできていないこと"
b="""### 4.5 優先の旗の使いすぎ（19:00 の教訓）
- 起きたこと：S3 の最終の試験を優先の旗（`HEAVY_PRIO=1`）で起こしたので、先に並んでいた CI4 の試験（17:04〜17:31 に並んだ ci4_memo・ci4_quick・ci4_k2）と S1 の zh_a3 が長く待ちました（zh_a3 は 7,350 秒待って始まった。CI4 の3本は 19:17 の時点でまだ始まっていなかった）。
  さらに、優先の旗つきで起こした列（r101f の laneRF）があとから並べた試験（mode_restore、bigbrowser 7,000 MiB）も「1日前」の印になり、zh（8,600 MiB）が動いている間はメモリの上限で入れないまま先頭に居すわったので、先着順の決まり（M5）によって、うしろの試験がすべて止まりました。
- いまの決まり：**優先の旗は使いません**（19:00 から）。先頭に居すわった印は、実際に並んだ時刻に書きなおしました（19:2x、待ちの印の時刻だけ。試験の中身は変えていない）。
- 「CI4 の先行開発を必要以上に遅らせない」ため、S3 の補いの試験も先着順で並べます。

## 5. まだできていないこと"""
assert t.count(a)==1; t=t.replace(a,b,1); open(p,'w',encoding='utf-8').write(t); print('ok')
EOF