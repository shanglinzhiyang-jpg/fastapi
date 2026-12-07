#!/bin/bash
# CI4 第2段.2a E-T10：独立した審査に渡すフォルダ work/ci4e/review2/data を作る（work/ci4d/u2f_pack.sh の写し）。書いた時刻はファイルの保存の時刻を見ること。
#   渡すのは写真と元のデータの表だけ（作った側の説明・結論・前の審査の記録は入れない）。
#   photos_c2：球跡タブの場面 A・B・C（縦 390・320・360）、D（縦 390・320）、F・G（縦 390・320）。審査する版 O57ze2（out/ci4e2/s）、
#     比べる前の版は O57zd4（第1段.3 の写真 out/ci4d/b。E-T9 の注：球跡タブの部分は O57zd4 と O57ze1 で同じコードなので、O57zd4 の写真を前とする。報告に書く）。
#   photos_analysis：分析タブの CI4 の欄（ci4_ui4 の写真。O57ze2 と比べる用の O57ze1、縦 390・360・320）。
#   表：球跡タブは u2_data.py ほか（第1段.3 と同じ作り方）。分析タブは ci4_ui4 の書き出しから mkdata.py（第2段.1 と同じ作り方）。
#   使い方：bash work/ci4e/u2g_pack.sh（ci4e2_s・ci4e2_c が終わってから）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; B=out/ci4e2/s; OB=out/ci4d/b; C=out/ci4e2/c; V=O57ze2; P=O57zd4; U=work/ci4e/review2/data
rm -rf $U; mkdir -p $U/photos_c2 $U/photos_analysis work/ci4e/review2/crop
for v in $V; do cp $B/c2shot2/${v}_*.png $B/c2shot2_360/${v}_*.png $U/photos_c2/; cp $B/c2shotF/${v}_[FG]_*.png $U/photos_c2/; cp $B/D_use/${v}_D_*.png $U/photos_c2/; done
cp $OB/c2shot2/${P}_*.png $OB/c2shot2_360/${P}_*.png $U/photos_c2/; cp $OB/c2shotF/${P}_[FG]_*.png $U/photos_c2/; cp $OB/c2shotD/${P}_D_*.png $U/photos_c2/
for v in O57ze2 O57ze1; do for f in $C/shots_$v/*.png; do cp $f $U/photos_analysis/${v}_$(basename $f); done; done
# 場面 D：どの幅で対象の場面（最初のサインが投手・首振りあり）が撮れたか
H390=MISS; H320=MISS; grep -q "D 390x844 HIT" out/ci4e2/ci4e2_s.out && H390=HIT; grep -q "D 320x640 HIT" out/ci4e2/ci4e2_s.out && H320=HIT
echo "場面 D：縦 390 $H390・縦 320 $H320"
python3 -I work/ci4/u2_data.py $B/c2shot2/$V.json $V $U/data_c2.md
python3 -I work/ci4d/u2f_fix.py $U/data_c2.md $V $P
python3 -I work/ci4/u2_data_run.py $B/D_use/$V.json "$V（場面 D、縦 390、2004年 巨人のセーブ）" $U/data_c2_D.md 0 "直す前の版（$P、同じセーブ・同じ手順）は \`photos_c2/${P}_D_390x844_0〜4.png\`。ただし $P の縦 390 は、写真の道具の進み方のちがいで別の場面（この表の場面ではない）になった。前と後は縦 320 で比べる"
python3 -I work/ci4/u2_data_run.py $B/D_use/$V.json "$V（場面 D、縦 320、2004年 巨人のセーブ）" $U/data_c2_D320.md 1 "直す前の版（$P、同じセーブ・同じ手順）は \`photos_c2/${P}_D_320x640_0〜4.png\`"
python3 -I work/ci4b/u2e_dataF.py $B/c2shotF/$V.json "$V（場面 F・G、縦 390、配球サインをタップしたあと）" $U/data_c2_FG.md 0 "直す前の版（$P、同じセーブ・同じ手順）は \`photos_c2/${P}_<場面>_390x844_0〜4.png\`"
python3 -I work/ci4b/u2e_dataF.py $B/c2shotF/$V.json "$V（場面 F・G、縦 320、配球サインをタップしたあと）" $U/data_c2_FG320.md 1 "直す前の版（$P、同じセーブ・同じ手順）は \`photos_c2/${P}_<場面>_320x640_0〜4.png\`"
python3 -I work/ci4e/review/mkdata.py $C/ui4_O57ze2.json O57ze2 $U/data_analysis_O57ze2.md
python3 -I work/ci4e/review/mkdata.py $C/ui4_O57ze1.json O57ze1 $U/data_analysis_O57ze1.md
echo "$H390 $H320" > work/ci4e/review2/dhit.txt
ls $U; echo "photos_c2 $(ls $U/photos_c2 | wc -l) photos_analysis $(ls $U/photos_analysis | wc -l)"
