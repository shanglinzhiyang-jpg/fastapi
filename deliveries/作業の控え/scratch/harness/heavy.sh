#!/bin/bash
# 重い試験の同時実行の制限（メモリ不足の防止）。2026-12-06、ユーザーの指示「重いブラウザ試験の同時実行数を制限する」。
# 使い方：bash heavy.sh <browser|zh|meas|hl|stat> <command...>
# 版2（2026-12-06 14:20 の2回目の OOM のあと）：
#   1回目（12:42）：zh 2 つ＋Chromium で zh が殺された → 版1（数の決まり R1〜R3）を作った。
#   2回目（14:15）：版1は「ブラウザ」と「zh」しか数えず、中くらいのヘッドレスの試験（s3_fault_hl.js 約 3.7 GB）を道具を通さずに始めたため、
#     zh 8.3 GB＋ブラウザ＋ヘッドレスで足りなくなり、zh がまた殺された。あわせて、pgrep -c が 0 件のとき「0」を2回出して比べに失敗する不具合があった。
# 版2.1（2026-12-06 15:00）：bp7_years を hl でなく zh の大きさで数える（tz で動かすと hl と二重に数えていた）。S1 の s1_b4 を hl で数える。
# 版2.2（2026-12-06 15:00）：版2.1 の2つの不具合を直した。
#   (1) ブラウザの数：chrome-headless-shell の「--headless」を含むプロセスを数えていたが、1つのブラウザに6つ（zygote・gpu・utility・renderer）あり、
#       ブラウザ1つで 6 と数えて、ほかの重い試験がすべて止まった。→ 本体（--type= の無いもの）だけ数える。
#   (2) 同じ種類の、道具を通したもの（印）と通さないもの（名前）を max でまとめていたので、hl を道具で1つ・道具の外で1つ動かすと 1 と数えた。
#       → 名前で数えるときは、先祖に heavy.sh があるもの（印で数え済み）を除き、印の数に足す。
# 版2.3（2026-12-06 15:35 の3回目の OOM のあと）：mode_restore.js（モードの復元の試験）のブラウザは、ページのヒープを 6 GB まで許す設定で、
#   実際にページ（renderer）が 6.8 GB まで増えて、cgroup のメモリ不足で殺された（Target crashed）。見積もり 2600 は小さすぎた。
#   → 種類 bigbrowser（見積もり 7000）を足し、M3 の「ブラウザ 2 つまで」に数える。browser で呼ばれても、コマンドが BIG_PAT に合うものは bigbrowser として数える。
#   （動いている heavy.sh を壊さないよう、このファイルは新しいファイルを作って mv で置きかえる）
# 版2.4（2026-12-06 16:55）：大きい試験が待ち続ける（飢える）のを直した。モードの復元の試験（bigbrowser 7000）が 15:35 から、zh が 15:05 から、
#   小さいヘッドレスの試験（hl）が次々に枠を取るので 80 分以上始まらなかった。→ M5 を足した。
#   （動いている heavy.sh を壊さないよう、新しいファイルを作って mv で置きかえる。版2.3 のまま待っているものは、待ちの印を手で作って順番に入れる）
# 版2.5（2026-12-06 17:05）：優先の順。環境変数 HEAVY_PRIO=1 の試験（修正版 S3 の最終の試験＝ユーザーの指示「独立した優先修正版」）は、
#   待ち始めの時刻を 1 日前として印に書く（版2.4 のまま待っているものからも、先に待っているものに見える）。ほかは 2.4 と同じ先着順。
# 版2.6（2026-12-06 20:10）：M5 の追い越しの条件を、待っている大きい試験を遅らせない範囲で広げた（埋め戻し）。
#   S1 の zh（8600）が走っている間、先頭で待つモードの復元（bigbrowser 7000）は zh が終わるまで入れない。版2.5 では「いまの合計＋自分＋先のもの ≦ 上限」
#   なので、後ろの小さい試験も全部待ち、75 分ほど何も動かなかった（メモリは 8 GB 以上空いていた）。
#   → 先のものが上限のためにいま入れないときだけ、「いま動いているうちいちばん大きい見積もりのものが終わったとき、先のものが自分と一緒に入る」
#     （合計−いちばん大きいもの＋自分＋先のもの ≦ 上限）なら追い越してよい。先のものがいま入れるときは版2.5 のまま（いまの合計＋自分＋先のもの ≦ 上限）。
#     ブラウザどうしは、いまのブラウザの数＋自分＋先のもの ≦ 2 のときだけ。メモリの決まり（M1〜M4：見積もり・上限 13500・空き・ブラウザ 2 つまで）は変えない。
#   この条件では、zh が走っている間に先に始められるのは1つだけ（2つ目は 15000 で上限を超える）で、zh が終われば先のものはすぐ入る。
#   （動いている heavy.sh を壊さないよう、新しいファイルを作って mv で置きかえる。待っている古い heavy.sh は版2.5 のまま）
# 版2.7（2026-12-08 10:45）：回帰試験の一時停止。ユーザーの指示「B-2a の開発を優先。いま動いている回帰試験は安全な区切りまで進め、後続の開始を一時停止」。
#   先祖（8代まで）のどれかが回帰試験の台本（out/r1NN…/run.sh・p61.sh・go.sh・wait_go.sh）を読む bash（コマンドの2つ目の引数がその台本）で、印のファイル $L/pause_reg（環境変数 HEAVY_PAUSE_FILE で別の場所）があるとき、
#   入らずに待つ（待ちの印 $L/wait/<pid> も消して、ほかの試験の先着順をふさがない。止まりが解けたら、もとの時刻で待ちの印を書きなおす）。動いている試験は止めない（印をとらない）。
#   印のファイルに「allow <回の名前>」の行があれば、その回は止めない。印のファイルを消せば、待っている回帰試験はそのまま続く（試験の中身・時間の上限は変わらない：timeout は入ったあとに始まる）。
#   （動いている heavy.sh を壊さないよう、新しいファイルを作って mv で置きかえる。版2.6 のまま待っているものは止まらない）
# 決まり（この機械：4 CPU・16 GB。cgroup の上限も 16 GB）：
#   M1 種類ごとの見積もり（ピーク）：browser 2600・zh 8600・meas 7200・hl 4000・stat 1200（MiB）。
#   M2 動いている重い試験の見積もりの合計＋始めるものの見積もり ≦ 13500 MiB のときだけ始める。
#      数えるのは、この道具で始めたもの（$L/run/<種類>.<pid>）と、この道具を通さずに動いているもの（プロセスの名前で数える：
#      s1_zh.js＝zh、s1_meas.js＝meas、s1_stat.js＝stat、s3_fault_hl.js・mode_restore.js のヘッドレス＝hl。chrome-headless-shell の数＝browser）。
#   M3 ブラウザ（Chromium）は同時に 2 つまで。
#   M4 始める前に、空きメモリ（MemAvailable）が、始めるものの見積もり以上あること。
#   M5 先に待ち始めたもの（$L/wait/<pid> に「種類 時刻」）を追い越さない。ただし、自分を始めても、先に待っているそれぞれが入る余地が残る
#      （版2.6：先のものが上限でいま入れないときは、いまの合計−動いているうちいちばん大きい見積もり＋自分＋先のもの ≦ 上限。入れるときは、いまの合計＋自分＋先のもの ≦ 上限。ブラウザどうしは、いまのブラウザの数＋自分＋先のもの ≦ 2）ときだけは先に始めてよい。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
L=$S/locks; mkdir -p $L/run
cls=$1; shift
declare -A EST=([browser]=2600 [bigbrowser]=7000 [zh]=8600 [meas]=7200 [hl]=4000 [stat]=1200)
BIG_PAT='mode_restore\.js'
[ "$cls" = browser ] && echo "$*" | grep -qE "$BIG_PAT" && cls=bigbrowser
[ -n "${EST[$cls]}" ] || { echo "heavy.sh: 種類は browser・bigbrowser・zh・meas・hl・stat" >&2; exit 2; }
BUDGET=13500
alive() { local n=0 f p; for f in $L/run/$1.*; do [ -e "$f" ] || continue; p=${f##*.}; if kill -0 "$p" 2>/dev/null; then n=$((n+1)); else rm -f "$f"; fi; done; echo $n; }
# 名前で数える：先祖（5代まで）に heavy.sh があるもの（道具を通したもの＝印で数え済み）を除く
outside() { local n=0 p q i; for p in $(pgrep -f "$1" 2>/dev/null); do q=$p; i=0; local inh=0
    while [ $i -lt 5 ]; do q=$(awk '{print $4}' /proc/$q/stat 2>/dev/null); [ -z "$q" ] || [ "$q" -le 1 ] && break
      if tr '\0' ' ' < /proc/$q/cmdline 2>/dev/null | grep -q 'heavy\.sh'; then inh=1; break; fi; i=$((i+1)); done
    [ $inh = 0 ] && n=$((n+1)); done; echo $n; }
pc() { outside "$1"; }
cnt() { case $1 in
  zh) echo $(( $(pc '^node s1_zh\.js') + $(pc '^node .*bp7_years\.js') )) ;;   # bp7_years（年代の試験）は zh と同じくらいの大きさ（r101 から tz で動かす）
  meas) pc '^node .*s1_meas\.js' ;;
  stat) pc '^node s1_stat\.js' ;;
  hl) echo $(( $(pc '^node s3_fault_hl\.js') + $(pc '^node s1_b4\.js') )) ;;   # s1_b4（S1 の古いセーブの試験）は S1 の順番の道具がこの道具を通さずに動かす
  browser) local n=0 p; for p in $(pgrep -f 'chrome-headless-shell\.real' 2>/dev/null); do tr '\0' ' ' < /proc/$p/cmdline 2>/dev/null | grep -q -- '--type=' && continue; q=$p; i=0; inh=0
      while [ $i -lt 6 ]; do q=$(awk '{print $4}' /proc/$q/stat 2>/dev/null); [ -z "$q" ] || [ "$q" -le 1 ] && break; if tr '\0' ' ' < /proc/$q/cmdline 2>/dev/null | grep -q 'heavy\.sh'; then inh=1; break; fi; i=$((i+1)); done
      [ $inh = 0 ] && n=$((n+1)); done; echo $n ;;   # ブラウザ本体（--type= の無いもの。1つのブラウザに1つ）で、heavy.sh を通さずに起こしたもの
  bigbrowser) echo 0 ;;   # 道具の外のブラウザは browser で数える
esac; }
n_of() { echo $(( $(alive $1) + $(cnt $1) )); }   # 印（道具を通したもの）＋道具の外のもの
used() { local t=0 k; for k in "${!EST[@]}"; do t=$(( t + $(n_of $k) * ${EST[$k]} )); done; echo $t; }
mem() { awk '/^MemAvailable:/{print int($2/1024)}' /proc/meminfo; }
ok() { local u; u=$(used)
  { [ $cls = browser ] || [ $cls = bigbrowser ]; } && [ $(( $(n_of browser) + $(n_of bigbrowser) )) -ge 2 ] && return 1
  [ $(( u + ${EST[$cls]} )) -le $BUDGET ] || return 1
  [ "$(mem)" -ge ${EST[$cls]} ] || return 1; return 0; }
mkdir -p $L/wait; MYT=$(date +%s%N); [ "${HEAVY_PRIO:-5}" -le 1 ] 2>/dev/null && MYT=$((MYT - 86400000000000)); echo "$cls $MYT" > $L/wait/$$
isb() { [ "$1" = browser ] || [ "$1" = bigbrowser ]; }
# M5：先に待っているものを追い越すか（追い越すなら 0 以外を返す）
# 版2.6：動いているうちいちばん大きい見積もり（それが終わったときに先のものが入れるかで見る）
big() { local m=0 k; for k in "${!EST[@]}"; do [ $(n_of $k) -gt 0 ] && [ ${EST[$k]} -gt $m ] && m=${EST[$k]}; done; echo $m; }
fifo() { local f p c t u r nb; u=$(used); r=$(( u - $(big) )); nb=$(( $(n_of browser) + $(n_of bigbrowser) )); for f in $L/wait/*; do [ -e "$f" ] || continue; p=${f##*/}; [ "$p" = $$ ] && continue
    if ! kill -0 "$p" 2>/dev/null || compgen -G "$L/run/*.$p" > /dev/null; then rm -f "$f"; continue; fi
    read c t < "$f" 2>/dev/null || continue; [ -n "$t" ] && [ "$t" -lt $MYT ] || continue
    isb $cls && isb $c && [ $(( nb + 2 )) -gt 2 ] && return 1
    # 先のものがいま入れるなら版2.5 の条件（いまの合計＋自分＋先のもの）。いま入れない（上限で待っている）ときだけ、いちばん大きいものが終わったときで見る
    if [ $(( u + ${EST[$c]:-0} )) -le $BUDGET ]; then [ $(( u + ${EST[$cls]} + ${EST[$c]:-0} )) -le $BUDGET ] || return 1
    else [ $(( r + ${EST[$cls]} + ${EST[$c]:-0} )) -le $BUDGET ] || return 1; fi; done; return 0; }
trap 'rm -f $L/wait/$$' EXIT
PAUSE_F=${HEAVY_PAUSE_FILE:-$L/pause_reg}
regrun() { local q=$$ i=0 c; while [ $i -lt 8 ]; do q=$(awk '{print $4}' /proc/$q/stat 2>/dev/null); [ -z "$q" ] || [ "$q" -le 1 ] && return 1
    c=$(tr '\0' '\n' < /proc/$q/cmdline 2>/dev/null | sed -n 2p | grep -oE '/out/r1[0-9][0-9][a-z0-9]*/(run|p61|go|wait_go)\.sh$')   # 2つ目の引数（bash が読む台本）だけを見る
    [ -n "$c" ] && { c=${c#/out/}; echo ${c%%/*}; return 0; }; i=$((i+1)); done; return 1; }
RUN=$(regrun); psaid=0
paused() { [ -n "$RUN" ] && [ -e "$PAUSE_F" ] && ! grep -qx "allow $RUN" "$PAUSE_F" 2>/dev/null; }
t0=$(date +%s); said=0
while :; do
  if paused; then rm -f $L/wait/$$; [ $psaid = 0 ] && { echo "heavy.sh: 回帰試験 $RUN の一時停止（$PAUSE_F）のあいだ待つ $(date +%T)" >&2; psaid=1; }; sleep 15; continue; fi
  [ $psaid = 1 ] && { echo "$cls $MYT" > $L/wait/$$; echo "heavy.sh: 回帰試験 $RUN の一時停止が解けた $(date +%T)" >&2; psaid=2; }
  exec 9>$L/mutex; flock 9
  if ok && fifo; then touch $L/run/$cls.$$; rm -f $L/wait/$$; flock -u 9; exec 9>&-; break; fi
  flock -u 9; exec 9>&-
  if [ $said = 0 ]; then echo "heavy.sh: $cls を待つ（見積もりの合計 $(used) MiB＋${EST[$cls]}／上限 $BUDGET・空き $(mem) MiB・browser $(n_of browser) big $(n_of bigbrowser) zh $(n_of zh) meas $(n_of meas) hl $(n_of hl)）" >&2; said=1; fi
  sleep 5
done
w=$(( $(date +%s) - t0 )); [ $w -gt 0 ] && echo "heavy.sh: $cls を ${w} 秒待って始めた" >&2
trap 'rm -f $L/run/$cls.$$ $L/wait/$$' EXIT
"$@"; rc=$?
exit $rc
