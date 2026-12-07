#!/bin/bash
# 2026-12-07 07:27 U-2 の見なおし3回目（O57zc9）に渡すフォルダ work/ci4/u2d を作る。渡すのは写真と元のデータの表だけ（作った側の説明・結論は入れない）。
#   photos_c2：球跡タブの場面 A・B・C（O57zc9＝審査する版、O57zc8＝直す前の版。縦 390・320 と 360）。場面 D が写せていれば c2shotD も（O57zc9 と O57z4）。
#   photos_analysis：分析タブの5つの欄（O57zc9）。
#   data_c2.md：写真の道具の記録から u2_data.py で作った表（作り物の値は入れない）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; M=out/ci4/m; K=out/ci4/k; U=work/ci4/u2d
rm -rf $U; mkdir -p $U/photos_c2 $U/photos_analysis
cp $M/c2shot2/O57zc9_*.png $M/c2shot2_360/O57zc9_*.png $U/photos_c2/
cp $K/c2shot2/O57zc8_*.png $K/c2shot2_360/O57zc8_*.png $U/photos_c2/
if ls $M/c2shotD/O57zc9_D_*.png > /dev/null 2>&1; then cp $M/c2shotD/O57zc9_D_*.png $U/photos_c2/; ls $M/c2shotD/O57z4_D_390x844_*.png > /dev/null 2>&1 && cp $M/c2shotD/O57z4_D_390x844_*.png $U/photos_c2/; fi
# 2026-12-07 08:02 に変えた：O57z4 の場面 D は縦 390 だけ入れる（縦 320 は O57zc9 と試合の始まり方がちがい、別の場面になったので比べられない。NOTES の 08:02）。
cp $M/shots/*.png $U/photos_analysis/
python3 -I work/ci4/u2_data.py $M/c2shot2/O57zc9.json O57zc9 $U/data_c2.md
# 2026-12-07 08:03 に変えた：場面 D は縦 390 と 320 で別の場面になったので、幅ごとに表を作る（u2_data_run.py）。A・B・C の表の比べる相手を、入れた写真（O57zc8）に合わせる（u2d_fix.py）。
python3 -I work/ci4/u2d_fix.py $U/data_c2.md
if [ -f $M/c2shotD/O57zc9.json ] && ls $M/c2shotD/O57zc9_D_*.png > /dev/null 2>&1; then
  python3 -I work/ci4/u2_data_run.py $M/c2shotD/O57zc9.json 'O57zc9（場面 D、縦 390、2004年 巨人のセーブ）' $U/data_c2_D.md 0 'CI4 なしの版（O57z4、同じセーブ・同じ手順で同じ場面）は `photos_c2/O57z4_D_390x844_0〜4.png`'
  python3 -I work/ci4/u2_data_run.py $M/c2shotD/O57zc9.json 'O57zc9（場面 D、縦 320、2004年 巨人のセーブ。縦 390 とは別の試合の別の場面）' $U/data_c2_D320.md 1 'CI4 なしの版の同じ場面の写真は無い（O57z4 の縦 320 は別の場面になった）'
fi
ls $U $U/photos_c2 | head -80; ls $U/photos_analysis | wc -l
