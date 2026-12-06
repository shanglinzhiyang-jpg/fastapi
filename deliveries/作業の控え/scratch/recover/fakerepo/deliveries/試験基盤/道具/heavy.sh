#!/bin/bash
# 重い試験の同時実行の制限（メモリ不足の防止）。2026-12-06、ユーザーの指示「重いブラウザ試験の同時実行数を制限する」。
# 使い方：bash heavy.sh <browser|zh|meas|hl|stat> <command...>
# 版2（2026-12-06 14:20 の2回目の OOM のあと）：
#   1回目（12:42）：zh 2 つ＋Chromium で zh が殺された → 版1（数の決まり R1〜R3）を作った。
#   2回目（14:15）：版1は「ブラウザ」と「zh」しか数えず、中くらいのヘッドレスの試験（s3_fault_hl.js 約 3.7 GB）を道具を通さずに始めたため、
#     zh 8.3 GB＋ブラウザ＋ヘッドレスで足りなくなり、zh がまた殺された。あわせて、pgrep -c が 0 件のとき「0」を2回出して比べに失敗する不具合があった。
# 版2.1（2026-12-06 15:00）：bp7_years を hl でなく zh の大きさで数える（tz で動かすと hl と二重に数えていた）。S1 の s1_b4 を hl で数える。
# 決まり（この機械：4 CPU・16 GB。cgroup の上限も 16 GB）：
#   M1 種類ごとの見積もり（ピーク）：browser 2600・zh 8600・meas 7200・hl 4000・stat 1200（MiB）。
#   M2 動いている重い試験の見積もりの合計＋始めるものの見積もり ≦ 13500 MiB のときだけ始める。
#      数えるのは、この道具で始めたもの（$L/run/<種類>.<pid>）と、この道具を通さずに動いているもの（プロセスの名前で数える：
#      s1_zh.js＝zh、s1_meas.js＝meas、s1_stat.js＝stat、s3_fault_hl.js・mode_restore.js のヘッドレス＝hl。chrome-headless-shell の数＝browser）。
#   M3 ブラウザ（Chromium）は同時に 2 つまで。
#   M4 始める前に、空きメモリ（MemAvailable）が、始めるものの見積もり以上あること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
L=$S/locks; mkdir -p $L/run
cls=$1; shift
declare -A EST=([browser]=2600 [zh]=8600 [meas]=7200 [hl]=4000 [stat]=1200)
[ -n "${EST[$cls]}" ] || { echo "heavy.sh: 種類は browser・zh・meas・hl・stat" >&2; exit 2; }
BUDGET=13500
alive() { local n=0 f p; for f in $L/run/$1.*; do [ -e "$f" ] || continue; p=${f##*.}; if kill -0 "$p" 2>/dev/null; then n=$((n+1)); else rm -f "$f"; fi; done; echo $n; }
pc() { local c; c=$(pgrep -fc "$1" 2>/dev/null); echo "${c:-0}"; }   # pgrep -c は 0 件でも 0 を出す（終了コードは 1）。前の版の「|| echo 0」は 0 を2回出していた
cnt() { case $1 in
  zh) echo $(( $(pc '^node s1_zh\.js') + $(pc '^node .*bp7_years\.js') )) ;;   # bp7_years（年代の試験）は zh と同じくらいの大きさ（r101 から tz で動かす）
  meas) pc '^node .*s1_meas\.js' ;;
  stat) pc '^node s1_stat\.js' ;;
  hl) echo $(( $(pc '^node s3_fault_hl\.js') + $(pc '^node s1_b4\.js') )) ;;   # s1_b4（S1 の古いセーブの試験）は S1 の順番の道具がこの道具を通さずに動かす
  browser) pc 'chrome-headless-shell\.real --.*--headless' ;;   # ブラウザ本体（1つのブラウザに1つ）
esac; }
n_of() { local a b; a=$(alive $1); b=$(cnt $1); [ "$b" -gt "$a" ] && echo $b || echo $a; }
used() { local t=0 k; for k in "${!EST[@]}"; do t=$(( t + $(n_of $k) * ${EST[$k]} )); done; echo $t; }
mem() { awk '/^MemAvailable:/{print int($2/1024)}' /proc/meminfo; }
ok() { local u; u=$(used)
  [ $cls = browser ] && [ "$(n_of browser)" -ge 2 ] && return 1
  [ $(( u + ${EST[$cls]} )) -le $BUDGET ] || return 1
  [ "$(mem)" -ge ${EST[$cls]} ] || return 1; return 0; }
t0=$(date +%s); said=0
while :; do
  exec 9>$L/mutex; flock 9
  if ok; then touch $L/run/$cls.$$; flock -u 9; exec 9>&-; break; fi
  flock -u 9; exec 9>&-
  if [ $said = 0 ]; then echo "heavy.sh: $cls を待つ（見積もりの合計 $(used) MiB＋${EST[$cls]}／上限 $BUDGET・空き $(mem) MiB・browser $(n_of browser) zh $(n_of zh) meas $(n_of meas) hl $(n_of hl)）" >&2; said=1; fi
  sleep 5
done
w=$(( $(date +%s) - t0 )); [ $w -gt 0 ] && echo "heavy.sh: $cls を ${w} 秒待って始めた" >&2
trap 'rm -f $L/run/$cls.$$' EXIT
"$@"; rc=$?
exit $rc
