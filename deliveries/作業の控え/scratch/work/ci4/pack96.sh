set -e
# 納品96：CATCHER INTELLIGENCE 4.0 第1段.1（U-2 の見なおし2回目の指摘①②⑧を直した版）。版は O57zc9・headless152i（O57z4 ＋ CI4 のモジュール1つ）。
# 書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。pack95.sh の写しから、版の名前・結果の場所・第1段.1 の書類を変えた。
# 直し（このファイルの保存の時刻）：r104 が終わっていたら、その結果を CI4第1段.1/結果/r104 に入れる（前は「まだ始めていません」を書くだけだった）。
# 写真を入れると GitHub の1ファイル 100MB の上限を超えるので、写真は納品96a（dot-npb_96a_CI4第1段.1_写真.zip）に分ける。
# 使い方：bash work/ci4/pack96.sh
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
PH=O57zc9; HD=headless152i; W=work/ci4; K=out/ci4/k; M=out/ci4/m
Z=dot-npb_96_CI4第1段.1_見なおしの指摘の直し.zip
ZA=dot-npb_96a_CI4第1段.1_写真.zip
cp root90/var/$PH/out/manifest.O53.json out/manifest.$PH.json
CI4T="ci4_c2shot.js ci4_c2shot2.js ci4_c2shotR.js ci4_c2probe.js ci4_fix.js ci4_k1.js ci4_k2.js ci4_k34.js ci4_k4v3.js ci4_ledger.js ci4_memo.js ci4_p2diag.js ci4_p3.js ci4_prof.js ci4_quick.js ci4_real.js ci4_ui.js"
PH=$PH HD=$HD TESTS="lib.js same_hl.js state_hash.js s3_lib.js heavy.sh inputs_protect.js inputs_scan.js safe_rm.sh mode_restore.js $CI4T" bash tools/pack_off_hl.sh 96 $Z > $W/pack96_1.log 2>&1 || true
D=out/off/96
[ -f $D/dot-npb.html ] || { echo "pack failed"; tail -5 $W/pack96_1.log; exit 1; }
cp $HD/ai-physics.js $D/headless/
# これまでの書類（納品95のものをそのまま）
cp -r out/off/95/物理P0 out/off/95/物理P1 out/off/95/物理P2 out/off/95/物理P3 out/off/95/物理P4 out/off/95/物理P5 out/off/95/物理P6 out/off/95/物理P6.1 out/off/95/物理XBH out/off/95/物理P7 out/off/95/修正50_51 out/off/95/修正版S1_S2_S3 out/off/95/試験の結果 $D/
# CI4 第1段（納品95の書類。報告は 07:57 に訂正したもの）
cp -r out/off/95/CI4第1段 $D/
cp $W/CI4_S1_REPORT_draft.md $D/CI4第1段/CI4第1段_報告.md
if grep -q 'r103 end' out/r103/started.txt 2>/dev/null; then rm -rf $D/CI4第1段/結果/r103; mkdir -p $D/CI4第1段/結果/r103; (cd out/r103 && find . -type f \( -name '*.json' -o -name '*.log' -o -name '*.out' -o -name '*.md' -o -name '*.txt' -o -name '*.sh' \) -size -3M ! -name '*.save.json' ! -name '*state*.json' ! -name '*.in.json' -print0 | xargs -0 -I{} cp --parents {} $S/$D/CI4第1段/結果/r103/) || true
else printf '%s\n' "全体の回帰試験 r103（納品95の版 O57zc8・headless152h）は、この zip を作った時点（$(date +%H:%M)）でまだ実行中でした。" > $D/CI4第1段/結果/r103/実行中.txt; fi
# CI4 第1段.1
P=$D/CI4第1段.1; mkdir -p $P/ソース/部品 $P/結果 $P/道具 $P/審査
cp $W/CI4_S1_1_REPORT_draft.md $P/CI4第1段.1_報告.md
cp $W/mods_c9/tm_O53_99_zzci4a.js $P/ソース/
cp $W/src/core_ci4.js $W/src/memo_ci4.js $W/src/trk_ci4.js $W/src/aud_ci4.js $W/build_mod.sh $P/ソース/部品/
cp $W/k5_O57z4_O57zc9.diff $P/ソース/HTMLの差_O57z4_O57zc9.diff
cp $M/diff_O57zc8_O57zc9.diff $P/ソース/HTMLの差_O57zc8_O57zc9.diff
cp $M/diff_module_c8_c9.diff $P/ソース/モジュールの差_O57zc8_O57zc9.diff
cp $W/k5.py $W/u2_data.py $W/u2_data_run.py $W/u2d_fix.py $W/u2d_pack.sh $P/道具/
# 審査（U-2）：3回目の審査役の返事（そのまま）、渡した指示と表
[ -f $W/review/U-2_見なおし3回目_O57zc9.md ] && cp $W/review/U-2_見なおし3回目_O57zc9.md $P/審査/ || printf '%s\n' "U-2 の3回目の審査の返事は、この zip を作った時点（$(date +%H:%M)）でまだありませんでした。" > $P/審査/審査中.txt
cp $W/u2d_prompt.txt $P/審査/審査役への指示.txt
for f in data_c2.md data_c2_D.md data_c2_D320.md; do cp $W/u2d/$f $P/審査/渡した表_$f; done
# 結果（写真・大きいセーブ・写しは入れない）
copyres() { local src=$1 dst=$2; mkdir -p $dst; (cd $src && find . -type f \( -name '*.json' -o -name '*.log' -o -name '*.out' -o -name '*.md' -o -name '*.diff' -o -name '*.sh' -o -name '*.txt' \) -size -3M ! -path '*_tmp/*' ! -name '*.save.json' ! -name '*state*.json' ! -name '*.in.json' -print0 | xargs -0 -I{} cp --parents {} $S/$dst/) || true; }
copyres $M $P/結果/m
cp out/ci4/ci4_c9*.sh out/ci4/ci4_c9*.out $P/結果/ 2>/dev/null || true
cp out/rerun/NOTES.md $P/結果/試験の進め方の記録.md
if grep -q 'r104 end' out/r104/started.txt 2>/dev/null; then mkdir -p $P/結果/r104; (cd out/r104 && find . -type f \( -name '*.json' -o -name '*.log' -o -name '*.out' -o -name '*.md' -o -name '*.txt' -o -name '*.sh' \) -size -3M ! -name '*.save.json' ! -name '*state*.json' ! -name '*.in.json' -print0 | xargs -0 -I{} cp --parents {} $S/$P/結果/r104/) || true
else printf '%s\n' "この版の全体の回帰試験（r104）は、この zip を作った時点（$(date +%H:%M)）でまだ実行中でした。" > $P/結果/全体の回帰試験はまだ.txt; fi
printf '%s\n' 'CI4 第1段.1 の写真は、納品96a（deliveries/dot-npb_96a_CI4第1段.1_写真.zip）にあります。' > $P/結果/写真はこちら.txt
cat > $D/はじめに読んでください.txt <<'EOF2'
納品96：CATCHER INTELLIGENCE 4.0 第1段.1（見なおしの指摘を直した版）
- 遊ぶ版：dot-npb.html（O57zc9）。納品95（O57zc8）の CI4 のモジュールの、画面の部分（球跡タブ・分析タブ）だけを直した版です。ゲームの動き・セーブ・ヘッドレスは納品95と同じです（試験で確かめました）。
- ヘッドレス：headless/（headless152i）。
- 報告：CI4第1段.1/CI4第1段.1_報告.md（合格・不合格・未確認をすべて書きました）。第1段の報告は CI4第1段/CI4第1段_報告.md（07:57 に訂正したもの）。
- 写真は納品96a に分けました（GitHub の1ファイル 100MB の上限のため）。
EOF2
(cd $D && sha256sum dot-npb.html headless/*.js headless/*.mjs > SHA256SUMS.txt)
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
# 納品96a：写真
DA=out/off/96a; rm -rf $DA; mkdir -p $DA
for d in c2shot2 c2shot2_360 c2shotD shots qa_O57zc9; do [ -d $M/$d ] && { mkdir -p $DA/$d; (cd $M/$d && find . -type f \( -name '*.png' -o -name '*.json' \) -size -3M -print0 | xargs -0 -I{} cp --parents {} $S/$DA/$d/); }; done
printf '%s\n' '納品96（CI4 第1段.1、O57zc9）の写真です。報告は納品96の CI4第1段.1/CI4第1段.1_報告.md。' 'c2shot2・c2shot2_360：生中継の球跡タブの配球の段（場面 A・B・C）。名前は <版>_<場面>_<幅>_<0〜4>.png。' 'c2shotD：場面 D（捕手の要求と最初のサインがちがう場面）。O57zc9 は縦 390・320、O57z4（CI4 なし）は縦 390 が同じ場面（縦 320 は別の場面になった。報告 §2.1）。' 'shots：分析タブに足した5つの欄。qa_O57zc9：canvas_qa の写真と report.json。' > $DA/README.txt
rm -f out/off/$ZA; (cd $DA && zip -q -r -X "../$ZA" .)
ls -la out/off/$Z out/off/$ZA; du -sh $D $P $DA
grep -o "\"output_sha256\": \"[a-f0-9]*\"" out/manifest.$PH.json
