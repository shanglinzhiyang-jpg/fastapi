#!/bin/bash
# r113（r112 と比べ終わった回帰試験）の作業用の大きなファイルを gzip で縮める（ディスクの空きが 655MB まで減ったため。r110〜r112 と同じやり方）。
# 走っている DBUI-03 の回しなおし（dbui03_rerun）は外す。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; D=$S/out/r113
echo "GZ113_START $(date +%T) free=$(df -Pm $S | awk 'NR==2{print $4}')MB"
cd $D && while read -r f; do [ -f "$f" ] && nice -n 19 gzip -1 "$f"; done < gz_list.txt
printf 'このフォルダの中の作業用の大きなファイル（512KB より大きい・.log でない）を gzip で縮めた（ディスクの空きが足りないため。もとにもどすには gunzip）。対象は gz_list.txt。試験の入力の台帳（inputs/MANIFEST.json）に載っているものは外した。比べの道具 regcmp.py が読む物（8MB 以下の .json〔セーブを除く〕と .log）と、走っていた DBUI-03 の回しなおし（dbui03_rerun）は縮めていない。\n' > GZIP_README.txt
echo "GZ113_DONE $(date +%T) free=$(df -Pm $S | awk 'NR==2{print $4}')MB"
