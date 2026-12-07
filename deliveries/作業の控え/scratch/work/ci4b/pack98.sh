set -e
# 納品98：CATCHER INTELLIGENCE 4.0 第1段.2（理由の検査の誤り＝事実の名前のずれ、と U-2 の3回目の残りの指摘 1・3・4・6・7・8）。
# 版は O57zd3・headless152l（直し版 RL1 の O57zd1・headless152j ＋ CI4 のモジュール tm_O53_99_zzci4a.js の直し）。
# O57zd2・headless152k は途中の版（B-8(a) の折り返しが残っていたため O57zd3 を作った。計画の §4）。O57zd2 の結果は「結果/O57zd2_途中」に記録として入れる。
# 書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。pack96.sh・pack97.sh の写しから、版の名前・結果の場所・第1段.2 の書類を変えた。
# 写真は GitHub の1ファイル 100MB の上限のため、納品98a（dot-npb_98a_CI4第1段.2_写真.zip）に分ける。
# 直し版 RL1 の書類は out/off/97 から写す（r105 が終わっていたら、先に pack97.sh で 97 を詰めなおしておく）。
# 使い方：bash work/ci4b/pack98.sh
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
PH=O57zd3; HD=headless152l; W=work/ci4b; R=out/ci4c; R2=out/ci4b
Z=dot-npb_98_CI4第1段.2_理由の検査の誤りと見なおしの指摘.zip
ZA=dot-npb_98a_CI4第1段.2_写真.zip
cp root90/var/$PH/out/manifest.O53.json out/manifest.$PH.json
CI4T="ci4_c2shot.js ci4_c2shot2.js ci4_c2shotR.js ci4_reliefprobe.js rl_probe.js ci4_c2probe.js ci4_fix.js ci4_k1.js ci4_k2.js ci4_k34.js ci4_k4v3.js ci4_ledger.js ci4_memo.js ci4_p2diag.js ci4_p3.js ci4_prof.js ci4_quick.js ci4_real.js ci4_ui.js x_ils1.js x_ils2.js x_ils3.js x_ils4.js x_ils5.js x_ils6.js off_innsave.js"
PH=$PH HD=$HD TESTS="lib.js same_hl.js state_hash.js s3_lib.js heavy.sh inputs_protect.js inputs_scan.js safe_rm.sh mode_restore.js $CI4T" bash tools/pack_off_hl.sh 98 $Z > $W/pack98_1.log 2>&1 || true
D=out/off/98
[ -f $D/dot-npb.html ] || { echo "pack failed"; tail -5 $W/pack98_1.log; exit 1; }
cp $HD/ai-physics.js $D/headless/
# これまでの書類（納品97のものをそのまま）
cp -r out/off/97/物理P0 out/off/97/物理P1 out/off/97/物理P2 out/off/97/物理P3 out/off/97/物理P4 out/off/97/物理P5 out/off/97/物理P6 out/off/97/物理P6.1 out/off/97/物理XBH out/off/97/物理P7 out/off/97/修正50_51 out/off/97/修正版S1_S2_S3 out/off/97/試験の結果 out/off/97/CI4第1段 out/off/97/CI4第1段.1 out/off/97/直し版RL1 $D/
# CI4 第1段.2
P=$D/CI4第1段.2; mkdir -p $P/ソース $P/結果 $P/道具 $P/審査
cp $W/CI4_S1_2_REPORT_draft.md $P/CI4第1段.2_報告.md
cp $W/CI4B_PLAN.md $P/CI4第1段.2_計画.md
cp $W/mods_d3/tm_O53_99_zzci4a.js $P/ソース/
cp $R/diff_O57zd1_O57zd3.diff $P/ソース/HTMLの差_O57zd1_O57zd3.diff
cp $R/diff_O57zd2_O57zd3.diff $P/ソース/HTMLの差_O57zd2_O57zd3.diff
diff -u work/rl/mods_d1/tm_O53_99_zzci4a.js $W/mods_d3/tm_O53_99_zzci4a.js > $P/ソース/モジュールの差_O57zd1_O57zd3.diff || true
diff -u $W/mods_d2/tm_O53_99_zzci4a.js $W/mods_d3/tm_O53_99_zzci4a.js > $P/ソース/モジュールの差_O57zd2_O57zd3.diff || true
cp work/ci4/build_O57zd3.log $P/結果/build_O57zd3.log; cp work/ci4/build_O57zd2.log $P/結果/build_O57zd2.log
cp $W/factmap.py $W/audcmp.py $W/ci4_real2.js $W/fontprobe.js $W/fontshot.js $W/fontmeasure.js $W/ci4_c2shotF.js $W/u2e_dataF.py $W/ba.py $W/u2e_pack.sh $W/u2e_fix.py $W/pack98.sh $R/ci4c_go.sh $R/ci4c_a.sh $R/ci4c_b.sh $R/ci4c_f.sh $R/ci4c_d1re.sh $R/ci4c_sh2.sh $R2/ci4b_go.sh $R2/ci4b_a.sh $R2/ci4b_b.sh $R2/ci4b_f.sh $P/道具/
[ -f out/r106/run.sh ] && cp out/r106/go.sh out/r106/run.sh out/r106/p61.sh $P/道具/ 2>/dev/null || true
# 審査（U-2 の4回目）：審査役の返事（そのまま）と渡した指示
if [ -f $W/review/U-2_見なおし4回目_O57zd3.md ]; then cp $W/review/U-2_見なおし4回目_O57zd3.md $P/審査/; else printf '%s\n' "U-2 の4回目の審査の返事は、この zip を作った時点（$(date +%H:%M)）でまだありませんでした（報告を見ること）。" > $P/審査/審査はまだ.txt; fi
[ -f $W/review/prompt.txt ] && cp $W/review/prompt.txt $P/審査/審査役への指示.txt || true
[ -d $W/review/data ] && { for f in $W/review/data/*.md; do cp $f $P/審査/渡した表_$(basename $f); done; } || true
# 結果（写真・大きいセーブ・写しは入れない）
copyres() { local src=$1 dst=$2; mkdir -p $dst; (cd $src && find . -type f \( -name '*.json' -o -name '*.log' -o -name '*.out' -o -name '*.md' -o -name '*.diff' -o -name '*.sh' -o -name '*.txt' -o -name '*.py' \) -size -3M ! -path '*_tmp/*' ! -path './a/w_is/*' ! -name '*.save.json' ! -name '*state*.json' ! -name '*.in.json' -print0 | xargs -0 -I{} cp --parents {} $S/$dst/) || true; }
copyres $R $P/結果
copyres $R2 $P/結果/O57zd2_途中
cp out/rerun/NOTES.md $P/結果/試験の進め方の記録.md
if grep -q 'r106 end' out/r106/started.txt 2>/dev/null; then mkdir -p $P/結果/r106; (cd out/r106 && find . -type f \( -name '*.json' -o -name '*.log' -o -name '*.out' -o -name '*.md' -o -name '*.txt' -o -name '*.sh' \) -size -3M ! -name '*.save.json' ! -name '*state*.json' ! -name '*.in.json' -print0 | xargs -0 -I{} cp --parents {} $S/$P/結果/r106/) || true
else printf '%s\n' "この版の全体の回帰試験（r106）は、この zip を作った時点（$(date +%H:%M)）でまだ終わっていませんでした（報告を見ること）。" > $P/結果/全体の回帰試験はまだ.txt; fi
printf '%s\n' 'CI4 第1段.2 の写真は、納品98a・98b・98c（deliveries/CI4/dot-npb_98a_CI4第1段.2_写真.zip・dot-npb_98b_CI4第1段.2_写真2.zip・dot-npb_98c_CI4第1段.2_写真3.zip）にあります。' > $P/結果/写真はこちら.txt
cat > $D/はじめに読んでください.txt <<'EOF2'
納品98：CATCHER INTELLIGENCE 4.0 第1段.2（理由の検査の誤りと、見なおしの指摘の残りを直した版）
- 遊ぶ版：dot-npb.html（O57zd3）。納品97（O57zd1、直し版 RL1）の CI4 のモジュールの、理由の検査（事実の名前のずれ）と画面の部分（球跡タブ・分析タブ）だけを直した版です。試合の処理・1035・乱数・セーブの形は変えていません（試験で確かめました。報告を見ること）。
- ヘッドレス：headless/（headless152l）。
- 途中の版 O57zd2 の結果は CI4第1段.2/結果/O57zd2_途中 にあります（折り返しの直しが足りなかったため O57zd3 を作りました。報告を見ること）。
- 報告：CI4第1段.2/CI4第1段.2_報告.md（合格・不合格・未確認をすべて書きました）。計画と合格の基準：CI4第1段.2/CI4第1段.2_計画.md（試験の前に書いたもの）。
- これまでの書類（CI4 第1段・第1段.1、直し版 RL1 など）も入っています。
- 写真は納品98a・98b・98c に分けました（GitHub の1ファイル 100MB の上限のため）。
EOF2
(cd $D && sha256sum dot-npb.html headless/*.js headless/*.mjs > SHA256SUMS.txt)
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
# 納品98a：写真
DA=out/off/98a; rm -rf $DA; mkdir -p $DA
for d in c2shot2 c2shot2_360 c2shotD c2shotD_zd1re c2shotF shots qa_O57zd3 ba; do [ -d $R/b/$d ] && { mkdir -p $DA/$d; (cd $R/b/$d && find . -type f \( -name '*.png' -o -name '*.json' \) -size -3M -print0 | xargs -0 -I{} cp --parents {} $S/$DA/$d/); }; done
printf '%s\n' '納品98（CI4 第1段.2、O57zd3）の写真です。GitHub の1ファイル 100MB の上限のため、98a（c2shot2・c2shot2_360・c2shotD・c2shotD_zd1re）・98b（c2shotF・shots・qa_O57zd3）・98c（ba・O57zd2_途中_ba）の3つの zip に分けました。報告は納品98の CI4第1段.2/CI4第1段.2_報告.md。' 'c2shot2・c2shot2_360・c2shotD：生中継の球跡タブの配球の段（場面 A・B・C・D）。c2shotF：配球サインをタップしたあとの作戦・手動の球（場面 F・G）。名前は <版>_<場面>_<幅>_<0〜4>.png。O57zd1 が前、O57zd3 が後。' 'c2shotD_zd1re：場面 D の O57zd1 の縦 390 の撮りなおし（記録）。c2shotD の O57zd1 の縦 390 は、セーブを開いたあとに出る「球界シナリオ」の画面が道具の待つ時間の中に出たため、別の場面（上原のあとの継投）になった。撮りなおしても同じだった。場面 D の前と後は縦 320 で比べる（報告の §2.5）。' 'ba：前と後を並べた写真。shots：ci4_ui の写真。qa_O57zd3：canvas_qa の写真。' 'O57zd2_途中_ba：途中の版 O57zd2 と O57zd1 を並べた写真（記録）。' > $DA/はじめに読んでください.txt
[ -d $R2/b/ba ] && { mkdir -p $DA/O57zd2_途中_ba; cp $R2/b/ba/*.png $DA/O57zd2_途中_ba/; }
# 写真が 100MB を超えるので、3つの zip に分ける（O57zd3 の写真で 209MB になったため。書いた時刻はファイルの保存の時刻を見ること）
#   98a：球跡タブの場面 A・B・C・D の写真。98b：場面 F・G・分析タブ（shots）・canvas_qa。98c：前と後を並べた写真（ba、O57zd2_途中_ba）。
ZB=dot-npb_98b_CI4第1段.2_写真2.zip; ZC=dot-npb_98c_CI4第1段.2_写真3.zip
rm -f out/off/$ZA out/off/$ZB out/off/$ZC
(cd $DA && zip -q -r -X "../$ZA" はじめに読んでください.txt c2shot2 c2shot2_360 c2shotD c2shotD_zd1re)
(cd $DA && zip -q -r -X "../$ZB" はじめに読んでください.txt c2shotF shots qa_O57zd3)
(cd $DA && zip -q -r -X "../$ZC" はじめに読んでください.txt ba O57zd2_途中_ba)
for z in $ZA $ZB $ZC; do sz=$(stat -c %s out/off/$z); [ $sz -lt 95000000 ] || echo "TOO_BIG $z $sz"; done
ls -la out/off/$Z out/off/$ZA out/off/$ZB out/off/$ZC; du -sh $D $P $DA
grep -o "\"output_sha256\": \"[a-f0-9]*\"" out/manifest.$PH.json
