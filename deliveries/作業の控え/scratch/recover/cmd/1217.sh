kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; O=$S/out/r101z3; cat >> $O/notes.txt <<'EOF'

## 16:45〜17:00
- E-2 の切り分け（s3_heap、O57z3、legacy、30日、毎回新しいブラウザ）：gc 直後（h1）は on 209・off 227/226・offSnap 208・offJson 229・offHm 181 MB とばらつくが、
  2秒待ってもう一度 gc（h2）は on 173.2/173.4・off 174.8/174.3・offSnap 171.2・offJson 177.0・offHm 173.7 MB でそろう。S3 の包みは残るヒープを増やさない（on ≦ off）。
  前の E-2 の不合格（+14%）は、30日の直後に残っている非同期の仕事（IndexedDB への保存など）の分を gc 直後に測っていたため。→ 測り方の直し M4：s3_b30 の E-2 を「2秒待って gc」の値で判定（基準 +10% は変えない。gc 直後の値も記録に残す）。
- s3_m3smoke（O57z3、M1〜M3）：3モードとも B-0 の差なし（状態・一時記憶・物理の記録）・保存が終わらない一覧 0・待ち 0.2 秒・読みなおし 3.1〜3.6 秒。
  B-0s（同じページで開きなおし）は shadow・physics-v1 で物理の記録（状態の外）が2倍（717→1434、730→1460）＝前の回の記憶の持ち越し（直す前からある動き。表示だけ）。legacy は差なし（offMigrate の日付の差は、M3 の読みなおしのあとの同じページでは出ない＝開いていたセーブが同じ日のため）。
  新しく見つけたこと：shadow・physics-v1 で、1日を進めて戻ったあと次の操作までの間に乱数の状態が変わる（2回で一致しない。引いた数は同じ）。legacy は一致。→ s3_idle.js で診断中（laneB12）。
- K-4 の不合格（CI4 第1段）：getPitchLog に gameId を渡していなかった（試験の道具の誤り）。両方の版で NO_LOG・出力は同じ。ci4_k34.js 版2で gameId（保存中の詳しい記録の最初と最後の試合）を渡す。最終の CI4 の版で回しなおす。
- CI4 P-1：集計の時間を測った（ci4_prof、headless151c、2004年 270,057 球）。中央 69〜131 ms・12カウント 83〜90 ms・達成（X）28〜86 ms・検査 38〜53 ms・反復 13〜16 ms。
  → memo_ci4.js（CACHE_PRINCIPLES の C1〜C10）。O57zc3（O57z3＋CI4＋メモ、sha 00038ee013288a50、headless152c）。試験 ci4_memo.js（M-1〜M-4・P-1h）を本物の記録と3モードで（memo.sh）。
EOF
echo ok