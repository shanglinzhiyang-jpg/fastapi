#!/bin/bash
# CI4 本体B-2a-3：試験の出力を git の 結果/b2a3/ に写す（B-2a-2 の b2a2_sync.sh の写し）（B-2a と同じ決まり：3 MB をこえるファイルは入れず、名前と大きさを 大きくて入れなかったファイル.txt に書く）。何度回してもよい。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; O=$S/out/ci4b2a3; R=/home/user/fastapi/deliveries/CI4/本体B/結果/b2a3
mkdir -p $R
for d in build_O57zh1:build smoke:smoke t:t q:q; do src=$O/${d%%:*}; dst=$R/${d##*:}; [ -d $src ] || continue; mkdir -p $dst; : > $dst/大きくて入れなかったファイル.txt
  ( cd $src && find . -type f ) | while read -r f; do sz=$(stat -c %s "$src/$f"); if [ $sz -gt 3145728 ]; then echo "$f $sz" >> $dst/大きくて入れなかったファイル.txt; else mkdir -p "$dst/$(dirname "$f")"; cp -p "$src/$f" "$dst/$f"; fi; done
  [ -s $dst/大きくて入れなかったファイル.txt ] || rm -f $dst/大きくて入れなかったファイル.txt; done
for f in $O/*.out; do [ -f "$f" ] && cp -p "$f" $R/; done
echo "B2A3_SYNC $(date +%T) $(du -sh $R | cut -f1)"
