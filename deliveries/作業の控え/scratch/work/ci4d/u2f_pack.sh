#!/bin/bash
# CI4 第1段.3：U-2 の見なおし5回目（O57zd4）に渡すフォルダ work/ci4d/review/data を作る（work/ci4b/u2e_pack.sh の写し）。書いた時刻はファイルの保存の時刻を見ること。
#   渡すのは写真と元のデータの表だけ（作った側の説明・結論・前の審査の記録は入れない）。比べる版は O57zd3（直す前の版、納品98）。
#   photos_c2：場面 A・B・C（O57zd4・O57zd3、縦 390・320・360）、場面 D（縦 390・320）、場面 F・G（縦 390・320）。写真は out/ci4d/b（O57zd3 の写真は out/ci4c/b から写したもの）。
#   場面 D の縦 390：列 b の写真は別の場面（関本・首振り0回）になったので、撮りなおし（out/ci4d/d/tryK）で対象の場面が撮れたらそれを使う。撮れなければ列 b のものを入れ、表 data_c2_D.md はその場面で作る（審査役への指示にそう書く）。
#   photos_analysis：分析タブの欄（O57zd4、列 b の ci4_ui の写真）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; B=out/ci4d/b; V=O57zd4; P=O57zd3; U=work/ci4d/review/data
rm -rf $U; mkdir -p $U/photos_c2 $U/photos_analysis
for v in $V $P; do cp $B/c2shot2/${v}_*.png $B/c2shot2_360/${v}_*.png $U/photos_c2/; cp $B/c2shotF/${v}_[FG]_*.png $U/photos_c2/; done
cp $B/c2shotD/${P}_D_*.png $B/c2shotD/${V}_D_320x640_*.png $U/photos_c2/
D390=""; for k in 1 2 3; do [ -f out/ci4d/d/try$k.txt ] && grep -q HIT out/ci4d/d/try$k.txt && { D390=out/ci4d/d/try$k; break; }; done
if [ -n "$D390" ]; then cp $D390/${V}_D_390x844_*.png $U/photos_c2/; DJ=$D390/$V.json; DN='直す前の版（O57zd3、同じセーブ・同じ手順）は `photos_c2/O57zd3_D_390x844_0〜4.png`'
else cp $B/c2shotD/${V}_D_390x844_*.png $U/photos_c2/; DJ=$B/c2shotD/$V.json; DN='直す前の版の `photos_c2/O57zd3_D_390x844_*` は、写真の道具の進み方のちがいで別の場面になった（この表の場面ではない）。前と後は縦 320（`data_c2_D320.md`）で比べる'; fi
echo "場面 D 縦 390 の元: ${D390:-列 b（別の場面）}"
cp $B/shots/*.png $U/photos_analysis/
python3 -I work/ci4/u2_data.py $B/c2shot2/$V.json $V $U/data_c2.md
python3 -I work/ci4d/u2f_fix.py $U/data_c2.md $V $P
python3 -I work/ci4/u2_data_run.py $DJ 'O57zd4（場面 D、縦 390、2004年 巨人のセーブ）' $U/data_c2_D.md 0 "$DN"
python3 -I work/ci4/u2_data_run.py $B/c2shotD/$V.json 'O57zd4（場面 D、縦 320、2004年 巨人のセーブ）' $U/data_c2_D320.md 1 '直す前の版（O57zd3、同じセーブ・同じ手順）は `photos_c2/O57zd3_D_320x640_0〜4.png`'
python3 -I work/ci4b/u2e_dataF.py $B/c2shotF/$V.json 'O57zd4（場面 F・G、縦 390、配球サインをタップしたあと）' $U/data_c2_FG.md 0 '直す前の版（O57zd3、同じセーブ・同じ手順）は `photos_c2/O57zd3_<場面>_390x844_0〜4.png`'
python3 -I work/ci4b/u2e_dataF.py $B/c2shotF/$V.json 'O57zd4（場面 F・G、縦 320、配球サインをタップしたあと）' $U/data_c2_FG320.md 1 '直す前の版（O57zd3、同じセーブ・同じ手順）は `photos_c2/O57zd3_<場面>_320x640_0〜4.png`'
ls $U; ls $U/photos_c2 | wc -l; ls $U/photos_analysis | wc -l
