#!/bin/bash
# 2026-12-07 07:50 U-2 の見なおし3回目（O57zc9）に渡すフォルダ work/ci4/u2d を作る。渡すのは写真と元のデータの表だけ（作った側の説明・結論は入れない）。
#   photos_c2：球跡タブの場面 A・B・C（O57zc9＝審査する版、O57zc8＝直す前の版。縦 390・320 と 360）。場面 D が写せていれば c2shotD も（O57zc9 と O57z4）。
#   photos_analysis：分析タブの5つの欄（O57zc9）。
#   data_c2.md：写真の道具の記録から u2_data.py で作った表（作り物の値は入れない）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; M=out/ci4/m; K=out/ci4/k; U=work/ci4/u2d
rm -rf $U; mkdir -p $U/photos_c2 $U/photos_analysis
cp $M/c2shot2/O57zc9_*.png $M/c2shot2_360/O57zc9_*.png $U/photos_c2/
cp $K/c2shot2/O57zc8_*.png $K/c2shot2_360/O57zc8_*.png $U/photos_c2/
if ls $M/c2shotD/O57zc9_D_*.png > /dev/null 2>&1; then cp $M/c2shotD/O57zc9_D_*.png $U/photos_c2/; ls $M/c2shotD/O57z4_D_*.png > /dev/null 2>&1 && cp $M/c2shotD/O57z4_D_*.png $U/photos_c2/; fi
cp $M/shots/*.png $U/photos_analysis/
python3 -I work/ci4/u2_data.py $M/c2shot2/O57zc9.json O57zc9 $U/data_c2.md
if [ -f $M/c2shotD/O57zc9.json ] && ls $M/c2shotD/O57zc9_D_*.png > /dev/null 2>&1; then python3 -I work/ci4/u2_data.py $M/c2shotD/O57zc9.json 'O57zc9（場面 D、別のセーブ）' $U/data_c2_D.md; fi
ls $U $U/photos_c2 | head -80; ls $U/photos_analysis | wc -l
