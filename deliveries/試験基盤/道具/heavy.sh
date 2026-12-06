#!/bin/bash
# 重い試験の同時実行の制限（メモリ不足の防止）。2026-12-06、ユーザーの指示「重いブラウザ試験の同時実行数を制限する」。
# 使い方：bash heavy.sh <browser|zh> <command...>
#   browser：Chromium を使う試験。zh：s1_zh.js のような大きなメモリ（1つ 6 GB ほど）を使うヘッドレスの試験。
# 決まり（この機械：4 CPU・16 GB）：
#   R1 browser は同時に 2 つまで。zh が 1 つ動いているときは 1 つまで。zh が 2 つ動いているときは始めない（2026-12-06 の OOM：zh 2 つ＋Chromium で zh が殺された）。
#   R2 zh は同時に 2 つまで。browser が動いているときは、zh を合わせて 1 つまで。
#   R3 始める前に、空きメモリ（MemAvailable）が browser 3 GiB・zh 7 GiB 以上になるまで待つ。
#   数えるのは、この道具で始めたもの（$L/run の印）と、この道具を通さずに動いている s1_zh.js（pgrep）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
L=$S/locks; mkdir -p $L/run
cls=$1; shift
case "$cls" in browser) need=3145728 ;; zh) need=7340032 ;; *) echo "heavy.sh: class は browser か zh" >&2; exit 2 ;; esac
alive() { local n=0 f p; for f in $L/run/$1.*; do [ -e "$f" ] || continue; p=${f##*.}; if kill -0 "$p" 2>/dev/null; then n=$((n+1)); else rm -f "$f"; fi; done; echo $n; }
zhn() { local a b; a=$(alive zh); b=$(pgrep -fc "^node s1_zh\.js" 2>/dev/null || echo 0); [ "$b" -gt "$a" ] && echo $b || echo $a; }
mem() { awk '/^MemAvailable:/{print $2}' /proc/meminfo; }
ok() { local b z; b=$(alive browser); z=$(zhn)
  if [ $cls = browser ]; then [ $z -ge 2 ] && return 1; [ $z -eq 1 ] && [ $b -ge 1 ] && return 1; [ $b -ge 2 ] && return 1
  else [ $z -ge 2 ] && return 1; [ $b -ge 1 ] && [ $z -ge 1 ] && return 1; fi
  [ "$(mem)" -ge $need ] || return 1; return 0; }
t0=$(date +%s); said=0
while :; do
  exec 9>$L/mutex; flock 9
  if ok; then touch $L/run/$cls.$$; flock -u 9; exec 9>&-; break; fi
  flock -u 9; exec 9>&-
  if [ $said = 0 ]; then echo "heavy.sh: $cls を待つ（browser $(alive browser)・zh $(zhn)・空き $(( $(mem) / 1024 )) MiB）" >&2; said=1; fi
  sleep 5
done
w=$(( $(date +%s) - t0 )); [ $w -gt 0 ] && echo "heavy.sh: $cls を ${w} 秒待って始めた" >&2
trap 'rm -f $L/run/$cls.$$' EXIT
"$@"; rc=$?
exit $rc
