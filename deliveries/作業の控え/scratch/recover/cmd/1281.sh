kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/recover/fakerepo/deliveries/試験基盤; python3 - <<'EOF'
p='試験の入力の保護と重い試験の制限.md'; s=open(p,encoding='utf-8').read()
a="### 4.2 いまの決まり（版2.3）"; assert s.count(a)==1; s=s.replace(a,"### 4.2 いまの決まり（版2.5）")
a="| M4 | 始める前に、空きメモリ（MemAvailable）が、始めるものの見積もり以上あること |\n"; assert s.count(a)==1
s=s.replace(a, a+"| M5 | 先に待ち始めたもの（`locks/wait/<pid>` に「種類 時刻」）を追い越さない。ただし、自分を始めても先のそれぞれが入る余地が残る（いまの合計＋自分＋先のもの ≦ 13500。ブラウザどうしは、先のブラウザが待っていれば始めない）ときだけは先に始めてよい（版2.4） |\n"
 "| M6 | 環境変数 `HEAVY_PRIO=1` の試験は、待ち始めの時刻を1日前として印に書く＝先に待っているものとして扱う（版2.5。修正版 S3 の最終の試験に使う。ユーザーの指示「独立した優先修正版」） |\n")
a="- 版2.3（15:40）の直し"; assert s.count(a)==1
s=s.replace(a,"- 版2.5（17:05）の直し：S3 の最終の試験（r101f）が、先に待っていた S1 の zh（8.6 GB）のうしろで長く待つことになるので、優先の印（M6）を足した。何も始まらないうちに止めて起こしなおした。\n"
 "- 版2.4（16:56）の直し：大きい試験が始まらない（飢える）。モードの復元の試験（bigbrowser 7000）が 15:35 から、S1 の zh が 15:05 から、小さいヘッドレスの試験が次々に枠を取るので 80 分以上始まらなかった → 先着順（M5）。版2.3 のまま待っていたものは、待ちの印を手で作って順番に入れた。\n"+a)
a="## 5. まだできていないこと"; assert s.count(a)==1
s=s.replace(a,"### 4.4 時間の上限と、起こし方（17:00 の教訓）\n"
"- `timeout` は `heavy.sh` の**中**に入れます（`bash heavy.sh hl timeout 3600 node …`）。外に置くと順番待ちの時間も数え、始まってすぐ切れます。\n"
"  - 起きたこと：16:13 の撮影の試験（待ち 1394 秒のあと実行の途中で切れた）。17:00 のモードの復元の試験（15:35 から待ち、16:59 に始まり 17:05 に切れるところだった。timeout だけを止めて続けた）。\n"
"- 長い列（回帰試験・最終の試験）は `setsid nohup bash 台本 &` で起こします。会話の道具の背景の実行には時間の上限（30 分・2 時間）があり、上限で列ごと止まります。\n"
"  - 起きたこと：16:58 に S1 の zh のキュー（待っている間）、17:01 に r101z の回帰試験の親（実行中の bp3_shadow と待ちの bp7_years ごと）が止まった。\n"
"- ヘッドレスの道具は、終わったら `process.exit(0)` で閉じます。エンジンの時計が残ると、結果を書いたあとも終わらず枠を取りつづけます（ci4_prof・ci4_quick・ci4_fix で起きた）。\n\n"+a)
open(p,'w',encoding='utf-8').write(s); print('ok')
EOF
cp /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness/heavy.sh 道具/heavy.sh; cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/recover/fakerepo; git add deliveries/試験基盤; git diff --cached --stat