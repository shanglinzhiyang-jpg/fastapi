#!/bin/bash
# r112（比べ終わった回帰試験）の作業用の大きなファイルを gzip で縮める（ディスクの空きが足りないため。r110・r111 と同じやり方）。
# 第3段.3 の静かな時間（S33_QUIET_DONE）が終わってから始める。ただし空きが 300MB を切ったら、その場で始める（その時刻を書く）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; D=$S/out/r112
until grep -q '^S33_QUIET_DONE' $S/out/s33/b/quiet.out 2>/dev/null; do a=$(df -Pm $S | awk 'NR==2{print $4}'); if [ "$a" -lt 300 ]; then echo "GZ112_EARLY free=${a}MB $(date +%T)"; break; fi; sleep 30; done
echo "GZ112_START $(date +%T) free=$(df -Pm $S | awk 'NR==2{print $4}')MB"
cd $D && while read -r f; do [ -f "$f" ] && nice -n 19 gzip -1 "$f"; done < gz_list.txt
printf 'このフォルダの中の作業用の大きなファイル（512KB より大きい・.log でない）を gzip で縮めた（ディスクの空きが足りないため。もとにもどすには gunzip）。対象は gz_list.txt。試験の入力の台帳（inputs/MANIFEST.json）に載っているものは無かった。比べの道具 regcmp.py が読む物（8MB 以下の .json〔セーブを除く〕と .log）は縮めていない（セーブ・8MB をこえる物・画像などだけ）。\n' > GZIP_README.txt
echo "GZ112_DONE $(date +%T) free=$(df -Pm $S | awk 'NR==2{print $4}')MB"
