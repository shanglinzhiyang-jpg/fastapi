#!/bin/bash
# CI4 第1段.2：U-2 の見なおし4回目（O57zd3。O57zd2 では審査をしていない）に渡すフォルダ work/ci4b/review/data を作る（u2d_pack.sh の写し）。書いた時刻はファイルの保存の時刻を見ること。
#   渡すのは写真と元のデータの表だけ（作った側の説明・結論・前の審査の記録は入れない）。
#   photos_c2：球跡タブの場面 A・B・C（O57zd3＝審査する版、O57zd1＝直す前の版。縦 390・320 と 360）と場面 D（O57zd3・O57zd1、縦 390・320）。
#   場面 F・G（ci4_c2shotF.js：配球サインをタップしたあとの作戦・手動の球）も入れる。
#   photos_analysis：分析タブの欄（O57zd3、ci4_ui の写真）。
#   data_c2*.md：写真の道具の記録から u2_data.py・u2_data_run.py（第1段.1 の道具をそのまま）で作った表（作り物の値は入れない）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; B=out/ci4c/b; V=O57zd3; U=work/ci4b/review/data
rm -rf $U; mkdir -p $U/photos_c2 $U/photos_analysis
for v in $V O57zd1; do cp $B/c2shot2/${v}_*.png $B/c2shot2_360/${v}_*.png $U/photos_c2/; ls $B/c2shotD/${v}_D_*.png > /dev/null 2>&1 && cp $B/c2shotD/${v}_D_*.png $U/photos_c2/; done
# 場面 D の O57zd1 の縦 390 は別の場面（撮りなおしても同じ別の場面。ci4c_d1re.sh）。表 data_c2_D.md は O57zd3 の場面なので、O57zd1 の縦 390 は比べる用に使えない。審査役への指示にそう書く。
for v in $V O57zd1; do ls $B/c2shotF/${v}_[FG]_*.png > /dev/null 2>&1 && cp $B/c2shotF/${v}_[FG]_*.png $U/photos_c2/; done
cp $B/shots/*.png $U/photos_analysis/
python3 -I work/ci4/u2_data.py $B/c2shot2/$V.json $V $U/data_c2.md
python3 -I work/ci4b/u2e_fix.py $U/data_c2.md $V
if [ -f $B/c2shotD/$V.json ] && ls $B/c2shotD/$V""_D_*.png > /dev/null 2>&1; then
  python3 -I work/ci4/u2_data_run.py $B/c2shotD/$V.json 'O57zd3（場面 D、縦 390、2004年 巨人のセーブ）' $U/data_c2_D.md 0 '直す前の版（O57zd1、同じセーブ・同じ手順）の縦 390 `photos_c2/O57zd1_D_390x844_0〜4.png` は、写真の道具の進み方のちがいで別の場面になった（この表の場面ではない）。前と後は縦 320（`data_c2_D320.md`）で比べる'
  python3 -I work/ci4/u2_data_run.py $B/c2shotD/$V.json 'O57zd3（場面 D、縦 320、2004年 巨人のセーブ）' $U/data_c2_D320.md 1 '直す前の版（O57zd1、同じセーブ・同じ手順）は `photos_c2/O57zd1_D_320x640_0〜4.png`'
fi
if [ -f $B/c2shotF/$V.json ]; then
  python3 -I work/ci4b/u2e_dataF.py $B/c2shotF/$V.json 'O57zd3（場面 F・G、縦 390、配球サインをタップしたあと）' $U/data_c2_FG.md 0 '直す前の版（O57zd1、同じセーブ・同じ手順）は `photos_c2/O57zd1_<場面>_390x844_0〜4.png`'
  python3 -I work/ci4b/u2e_dataF.py $B/c2shotF/$V.json 'O57zd3（場面 F・G、縦 320、配球サインをタップしたあと）' $U/data_c2_FG320.md 1 '直す前の版（O57zd1、同じセーブ・同じ手順）は `photos_c2/O57zd1_<場面>_320x640_0〜4.png`'
fi
ls $U; ls $U/photos_c2 | wc -l; ls $U/photos_analysis | wc -l
