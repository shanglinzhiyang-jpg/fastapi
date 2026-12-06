kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; O=$S/out/r101z3; cat >> $O/notes.txt <<'EOF'

## 2026-12-06 16:30 測り方の直し（M1〜M3）：s3_lib 版4・s3_browser 版4・s3_review_br 版4・s3_g9 版2（基準は変えない）
- 原因（診断 s3_b0diag・s3_g4diag・s3_g4b）：B-0・G-4 processDay の「やりなおし」・G-5b の差は、ゲームの取り消しの不具合ではなく、測り方から来ていた。
  (1) 1035 の詳しい記録の一覧 ai1035Arc.g[].st：IndexedDB への保存が非同期で終わる（'saving'→'ok'）。すぐ写すと、保存が終わったかどうかで差が出る。
  (2) 壁の時計から作る名前：ai1035Arc.id・g[].k2 の先頭（Date.now() から作る）・tm.run.startSave と .at（記録を始めた時刻）。
  (3) 同じページで開きなおすと、前の回のページの記憶が残る：物理の記録 BP2_S（状態の外。shadow・physics-v1 で数が2倍）、オフシーズンの移行の写しの日付 tm.off.backup.at・migLog.before.at（offMigrate が前に開いていたセーブの日付 TM_CUR を使う）。
- 直し：M1 保存が終わるのを待ってから写す（最大8秒。保存を始めて10秒以内の 'saving' だけ待つ。待っても終わらない一覧は「1035の記録の保存が終わらない」として差に数える）。
         M1b 1週間の各日の頭の同期の写しは、保存の途中の一覧の st を 'ok' として比べる（相手が 'err' なら差になる）。
         M2 dropMs に壁の時計の名前3つを足す（k2 の名前より後ろは比べる）。
         M3 開く前に毎回ページを読みなおす（新しいページで1回ずつ測るのと同じ）。同じページで開きなおした回は B-0s に参考（判定しない）として残す。
- 直す前からある動き（直さない。報告に書く）：(3) の2つ。物理の記録の持ち越しは表示だけ（セーブの中身・試合には入らない）。backup.at は移行の写しの日付の記録だけ。
- 小さな確かめ：s3_m3smoke.js（O57z3、laneB11）。そのあと最終の版で全部を回しなおす。
- 走っていた s3_g9（laneB7、O57z/O57z2）は 16:30:40 に古い版（v1）で始まっていた（入れかえは 16:31）。結果は参考にする。最終の版で版2を回す。
EOF
ls /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/recover/fakerepo/deliveries/ | head -30; find /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/recover/fakerepo/deliveries -name "CACHE_PRINCIPLES*" | head