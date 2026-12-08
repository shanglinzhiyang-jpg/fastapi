#!/bin/bash
# out/off/1〜56（古い納品の作業用の写し。納品の zip は別にある）の大きな文字のファイル（.html・.js・.json・.md・.tsv、512KB より大きい）を gzip で縮める。
# ディスクの空きが 800MB 前後まで減ったため。消さない（もとにもどすには gunzip）。97・99・100・101・103 と root90/var の写しにはさわらない。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
cd $S/out/off || exit 1
echo "GZOFF_START $(date +%T) free=$(df -Pm $S | awk 'NR==2{print $4}')MB"
find $(seq 1 56) -type f -size +512k \( -name "*.html" -o -name "*.js" -o -name "*.json" -o -name "*.md" -o -name "*.tsv" \) 2>/dev/null | sort > gz_list_1_56.txt
while read -r f; do [ -f "$f" ] && nice -n 19 gzip -1 "$f"; done < gz_list_1_56.txt
printf 'out/off/1〜56 の中の大きな文字のファイル（.html・.js・.json・.md・.tsv、512KB より大きい）を gzip で縮めた（ディスクの空きが足りないため。消していない。もとにもどすには gunzip）。対象は gz_list_1_56.txt。97〜104 にはさわっていない。\n' > GZIP_README_1_56.txt
echo "GZOFF_DONE $(date +%T) free=$(df -Pm $S | awk 'NR==2{print $4}')MB"
