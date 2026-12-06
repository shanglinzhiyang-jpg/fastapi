kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat >> $S/out/r101z3/notes.txt <<'EOF'

## 17:00〜 最終の試験の準備
- s3_idle（O57z3、3秒の待ち×3回）：何もしていない間の乱数は、3モードとも（legacy もふくむ）タイトルの花火（window.__TitleFX の step・burst・draw、rAF）から引かれていた（3秒で 1326〜2339 回）。
  本物の流れ（新しく始める・続きから）は、タイトルを出るとき FX('stop') を呼ぶので、ゲームの中では花火は動かない。試験はタイトルを通らず openNPB を直接呼ぶため動きつづけた。
  → ゲームの不具合ではない（試験の道具の開き方の差）。測り方の直し M5：開く前に __TitleFX.stop()（s3_browser・review_br・b30・idle 版2。g9・m3smoke は review_br・browser の PAGE を読む）。確かめ：r101f の s3_idle2（stopfx=1）。
- s3_b30 版3（M4）：30日の直後に乱数を記録 → 2秒＋保存の終わり（最大8秒）を待って gc → heap2 で E-2 を判定（基準 +10% は変えない。gc 直後の heap1 も記録）。
- heavy.sh 版2.4（16:56）：大きい試験の飢え（mode_restore_before2 が 15:35 から 80 分以上、zh が 15:05 から始まらない）→ M5 先着順（追い越しは、先のものが入る余地が残るときだけ）。
  版2.5（17:05）：HEAVY_PRIO=1（S3 の最終の試験）を先に。
- 背景の時間の上限で止まったもの：S1 の zh_a3 のキュー q4（16:58、待っている間）・r101z の回帰試験の親（17:01、bp3_shadow 実行中・bp7_years 待ち）。
  timeout が heavy.sh の外にあり待ち時間を数えていたもの：mode_restore_before2（16:59 に始まり 17:05 で切れるところ → timeout だけ止めた）・memo.sh。
  → 以後の試験は timeout を heavy.sh の中に入れ、setsid で起こす（r101f・memo2.sh・q5.sh）。
- 終わっても閉じない道具（ヘッドレスの時計が残る）：ci4_prof・ci4_quick・ci4_fix（結果は書き終わってから止めた。EXIT 143 は止めたため）→ 版2で process.exit(0)。
- CI4 memo_real（版1）：M-1・M-3・M-4 合格、M-2 不合格 → 原因は試験の道具：run の返事の包みにある ms（かかった時間）まで比べていた。ci4_memo 版2で ms・requestId だけ除く（基準は変えない）。memo2.sh で4本やりなおし。
- r101z（O57z・headless144）の回帰：終わった 45 本はすべて EXIT 0（bp5_map の MAP-13 だけ不合格 ＝ r98 から同じ。S3 と関係なし）。止まる前に終わらなかったもの：p61_years・laneE（p7_*・bp2_api・s2_*・mode_restore）。
- O57z → O57z3 の差（diff 45 行）：daytx-3（開幕を待つ日の比べ方 daytxGames）・zzzzz4arc（bp4TxRestore の包み）。どちらも取り消しの道すじだけで動く。
  → r101f（O57z3・headless146、HEAVY_PRIO=1、setsid）：S3 の受入試験の全部（M1〜M5）＋回帰の差分（same_hl 146/144・bp4_tx・bp4_commit・bp4_ui・eq10・laneE 全部・p61_years）。ほかの回帰は r101z の結果を使う（報告に書く）。
EOF
echo ok