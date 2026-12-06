kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat >> $S/out/r101z3/notes.txt <<'EOF'

## 16:00〜 S3 の直し（試験で見つけたもの）
- G-9（review_br の legacy・shadow で FAIL）：bp4TxRestore が JSON の写しから一覧 ai1035Arc.g をもどすため、写しの時に保存中（st 'saving'）だった項目は新しい入れ物になり、
  IndexedDB の書きこみの完了（alogSave の .then）が元の入れ物に 'ok' を書いても、もどした一覧は 'saving' のまま。
  → 新しいモジュール tm_O53_99_zzzzz4arc.js（ARCREL_VER s3-arc-1）：もどす直前の項目を k2+at で覚え、もどしたあとの 'saving' の項目が同じ保存の回なら元の入れ物に置きかえる。
  mods_s3c → O57z2（9fad33deda81a3db）・headless145。焦点の試験 s3_g9.js（laneB7、O57z と比べる・__ARCREL_OFF の回つき）。
- G-4 playRoundR（legacy・shadow で FAIL）：開幕を待つ日の「押す前にもどす」条件 `(S1 ? S1.done : null) === done0` が、開幕の前（S なし → null）と
  開幕の朝の処理で作られた S（done 0）を別のものとして比べ、監督の1試合のエラーで押す前にもどさなかった（kmPlayOne の取り消しだけ）。
  → zzzzz3day.js 版3（DAYTX_VER s3-daytx-3）：daytxGames（S なし・done なしを 0）で比べる。mods_s3d → O57z3（a667ccd2e7070efa）・headless146。
- G-4 processDay・deliverMorning の「やりなおすと対照と同じ」が「セーブ全体」で FAIL（取り消しは一致）：原因の候補は ai1035Arc の id（alogIdx が Date.now() で作る）と g[].st の時間差。
  診断 s3_g4diag.js（laneB8、O57z3、legacy・shadow、すぐ取る・保存を待って取る）。G-5b shadow の「物理の記録（状態の外）」も同じ診断で場所を出す。
- 要約の誤りの訂正：G-4 の3つは「取り消しは一致」ではなかった。playRoundR は取り消しの時点で不一致（上の不具合）。processDay・deliverMorning はやりなおしだけ不一致。
EOF
echo ok