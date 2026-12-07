set -e
# 納品99：CATCHER INTELLIGENCE 4.0 第1段.3（U-2 の見なおし4回目の「中」の指摘 1・2、球速の単位、1〜2字の最後の行）。
# 版は O57zd4・headless152m（納品98の O57zd3・headless152l に、CI4 のモジュール tm_O53_99_zzci4a.js の直しだけを足した版）。
# 書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。work/ci4b/pack98.sh の写しから、版の名前・結果の場所・第1段.3 の書類を変えた。
# 写真は GitHub の1ファイル 100MB の上限のため、納品99a・99b・99c に分ける。
# これまでの書類は out/off/98 から写す。
# 使い方：bash work/ci4d/pack99.sh
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
REPO=/home/user/fastapi/deliveries/CI4/第1段.3
PH=O57zd4; HD=headless152m; W=work/ci4d; R=out/ci4d
Z=dot-npb_99_CI4第1段.3_見なおしの中の指摘と球速の単位.zip
ZA=dot-npb_99a_CI4第1段.3_写真.zip; ZB=dot-npb_99b_CI4第1段.3_写真2.zip; ZC=dot-npb_99c_CI4第1段.3_写真3.zip
cp root90/var/$PH/out/manifest.O53.json out/manifest.$PH.json
CI4T="ci4_c2shot.js ci4_c2shot2.js ci4_c2shotR.js ci4_reliefprobe.js rl_probe.js ci4_c2probe.js ci4_fix.js ci4_k1.js ci4_k2.js ci4_k34.js ci4_k4v3.js ci4_ledger.js ci4_memo.js ci4_p2diag.js ci4_p3.js ci4_prof.js ci4_quick.js ci4_real.js ci4_ui.js x_ils1.js x_ils2.js x_ils3.js x_ils4.js x_ils5.js x_ils6.js off_innsave.js tip_ui.js"
PH=$PH HD=$HD TESTS="lib.js same_hl.js state_hash.js s3_lib.js heavy.sh inputs_protect.js inputs_scan.js safe_rm.sh mode_restore.js $CI4T" bash tools/pack_off_hl.sh 99 $Z > $W/pack99_1.log 2>&1 || true
D=out/off/99
[ -f $D/dot-npb.html ] || { echo "pack failed"; tail -5 $W/pack99_1.log; exit 1; }
cp $HD/ai-physics.js $D/headless/
# これまでの書類（納品98のものをそのまま）
for d in 物理P0 物理P1 物理P2 物理P3 物理P4 物理P5 物理P6 物理P6.1 物理XBH 物理P7 修正50_51 修正版S1_S2_S3 試験の結果 CI4第1段 CI4第1段.1 CI4第1段.2 直し版RL1; do cp -r out/off/98/$d $D/; done
# CI4 第1段.3
P=$D/CI4第1段.3; mkdir -p $P/ソース $P/結果 $P/道具 $P/審査
cp "$REPO/CI4第1段.3_報告.md" $P/CI4第1段.3_報告.md
cp $W/CI4_S1_3_PLAN.md $P/CI4第1段.3_計画.md
cp $W/mods_d4/tm_O53_99_zzci4a.js $P/ソース/
cp $R/diff_O57zd3_O57zd4.diff $P/ソース/HTMLの差_O57zd3_O57zd4.diff
diff -u work/ci4b/mods_d3/tm_O53_99_zzci4a.js $W/mods_d4/tm_O53_99_zzci4a.js > $P/ソース/モジュールの差_O57zd3_O57zd4.diff || true
cp work/ci4/build_O57zd4.log $P/結果/build_O57zd4.log
cp $W/fix13.py $W/ba.py $W/ci4_c2shot2_txt.js $W/ci4_c2shotF_txt.js $W/ci4_c2shotR_txt.js $W/txthook.py $W/u2f_fix.py $W/u2f_pack.sh $W/pack99.sh $P/道具/
[ -f out/r106/run.sh ] && cp out/r106/go.sh out/r106/run.sh out/r106/p61.sh $P/道具/ 2>/dev/null || true
# 審査（U-2 の見なおし5回目）：審査役の返事（そのまま）と渡した指示・表
cp $W/review/U-2_見なおし5回目_O57zd4.md $P/審査/
[ -f $W/review/prompt.txt ] && cp $W/review/prompt.txt $P/審査/審査役への指示.txt || true
[ -d $W/review/data ] && { for f in $W/review/data/*.md; do cp $f $P/審査/渡した表_$(basename $f); done; } || true
# 結果（写真・大きいセーブ・写しは入れない）
copyres() { local src=$1 dst=$2; mkdir -p $dst; (cd $src && find . -type f \( -name '*.json' -o -name '*.log' -o -name '*.out' -o -name '*.md' -o -name '*.diff' -o -name '*.sh' -o -name '*.txt' -o -name '*.py' \) -size -3M ! -path '*_tmp/*' ! -path './a/w_is/*' ! -name '*.save.json' ! -name '*state*.json' ! -name '*.in.json' -print0 | xargs -0 -I{} cp --parents {} $S/$dst/) || true; }
copyres $R $P/結果
cp out/rerun/NOTES.md $P/結果/試験の進め方の記録.md
if grep -q 'r106 end' out/r106/started.txt 2>/dev/null; then mkdir -p $P/結果/r106; (cd out/r106 && find . -type f \( -name '*.json' -o -name '*.log' -o -name '*.out' -o -name '*.md' -o -name '*.txt' -o -name '*.sh' \) -size -3M ! -name '*.save.json' ! -name '*state*.json' ! -name '*.in.json' -print0 | xargs -0 -I{} cp --parents {} $S/$P/結果/r106/) || true
else printf '%s\n' "この版の全体の回帰試験（r106）は、この zip を作った時点（$(date +%H:%M)）でまだ終わっていませんでした（報告を見ること）。" > $P/結果/全体の回帰試験はまだ.txt; fi
grep -q CI4D_TIP_DONE $R/tip_re.out 2>/dev/null || printf '%s\n' "C-T10 の原因を調べる回しなおし（tip_re.sh：O57zd4 を3回・O57zd1 を1回）は、この zip を作った時点（$(date +%H:%M)）でまだ終わっていませんでした（報告 §3.6 を見ること）。" > $P/結果/C-T10の回しなおしはまだ.txt
printf '%s\n' 'CI4 第1段.3 の写真は、納品99a・99b・99c（deliveries/CI4/dot-npb_99a_CI4第1段.3_写真.zip・dot-npb_99b_CI4第1段.3_写真2.zip・dot-npb_99c_CI4第1段.3_写真3.zip）にあります。' > $P/結果/写真はこちら.txt
cat > $D/はじめに読んでください.txt <<'EOF2'
納品99：CATCHER INTELLIGENCE 4.0 第1段.3（U-2 の見なおし4回目の「中」の指摘と、球速の単位・1〜2字だけの最後の行を直した版）
- 遊ぶ版：dot-npb.html（O57zd4）。納品98（O57zd3）の CI4 のモジュールの、球跡タブの部分（要求の行の名前と注・投手の代案の行・球速の単位・折り返し）だけを直した版です。試合の処理・1035・乱数・セーブの形は変えていません（試験で確かめました。報告を見ること）。
- ヘッドレス：headless/（headless152m）。
- 報告：CI4第1段.3/CI4第1段.3_報告.md（合格・不合格・未確認をすべて書きました。C-T3 一部不合格・C-T6 一部未確認・C-T9 不合格・C-T10 不合格があります）。計画と合格の基準：CI4第1段.3/CI4第1段.3_計画.md（試験の前に書いたもの）。
- これまでの書類（CI4 第1段・第1段.1・第1段.2、直し版 RL1 など）も入っています。
- 写真は納品99a・99b・99c に分けました（GitHub の1ファイル 100MB の上限のため）。
EOF2
(cd $D && sha256sum dot-npb.html headless/*.js headless/*.mjs > SHA256SUMS.txt)
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
# 納品99a・99b・99c：写真
#   99a：球跡タブの場面 A・B・C（c2shot2・c2shot2_360）と場面 D の撮りなおし（d）。99b：場面 D・F・G、分析タブ（shots）、O57zd3 の場面 D の文字（txtD_zd3）。99c：canvas_qa（qa_O57zd4）と前と後を並べた写真（ba）。
DA=out/off/99a; rm -rf $DA; mkdir -p $DA
for d in c2shot2 c2shot2_360 c2shotD c2shotF shots qa_O57zd4 txtD_zd3; do [ -d $R/b/$d ] && { mkdir -p $DA/$d; (cd $R/b/$d && find . -type f \( -name '*.png' -o -name '*.json' \) -size -80M -print0 | xargs -0 -I{} cp --parents {} $S/$DA/$d/); }; done
for d in d ba; do [ -d $R/$d ] && { mkdir -p $DA/$d; (cd $R/$d && find . -type f \( -name '*.png' -o -name '*.json' \) -size -80M -print0 | xargs -0 -I{} cp --parents {} $S/$DA/$d/); }; done
printf '%s\n' '納品99（CI4 第1段.3、O57zd4）の写真です。GitHub の1ファイル 100MB の上限のため、99a（c2shot2・c2shot2_360・d）・99b（c2shotD・c2shotF・shots・txtD_zd3）・99c（qa_O57zd4・ba）の3つの zip に分けました。報告は納品99の CI4第1段.3/CI4第1段.3_報告.md。' 'c2shot2・c2shot2_360・c2shotD・c2shotF：生中継の球跡タブの写真（場面 A・B・C・D・F・G）と、写真の文字の写し（*_txt.json）。d：場面 D の縦 390 の撮りなおし（3回）。shots：分析タブ。txtD_zd3：O57zd3 で撮った場面 D の文字の写し。qa_O57zd4：canvas_qa。ba：前（O57zd3）と後（O57zd4）を並べた写真。' > $DA/はじめに読んでください.txt
rm -f out/off/$ZA out/off/$ZB out/off/$ZC
(cd $DA && zip -q -r -X "../$ZA" はじめに読んでください.txt c2shot2 c2shot2_360 d)
(cd $DA && zip -q -r -X "../$ZB" はじめに読んでください.txt c2shotD c2shotF shots txtD_zd3)
(cd $DA && zip -q -r -X "../$ZC" はじめに読んでください.txt qa_O57zd4 ba)
for z in $Z $ZA $ZB $ZC; do sz=$(stat -c %s out/off/$z); [ $sz -lt 95000000 ] || echo "TOO_BIG $z $sz"; done
ls -la out/off/$Z out/off/$ZA out/off/$ZB out/off/$ZC; du -sh $D $P $DA
grep -o "\"output_sha256\": \"[a-f0-9]*\"" out/manifest.$PH.json
