set -e
# 納品103：CATCHER INTELLIGENCE 4.0 第2段.2b-2（自分の球団のサインの命令の説明・誤りの種類の直し。第2段.2b の F-T12 の軽い指摘）。
# 版は O57ze4・headless152q（納品102の O57ze3・headless152p に、説明の文・誤りの種類・新しい欄 cut・gameAsked・gameFound だけを足した版。画面は変えていない）。
# 書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。work/ci4e/pack102.sh の写しから、版の名前・結果の場所・第2段.2b-2 の書類を変えた。
# 写真（canvas_qa だけ）は納品103a の zip に分ける。これまでの書類は out/off/102 から写す。
# 使い方：bash work/ci4e/pack103.sh
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
REPO=/home/user/fastapi/deliveries/CI4/第2段.2
PH=O57ze4; HD=headless152q; W=work/ci4e; R=out/ci4e4
Z=dot-npb_103_CI4第2段.2b-2_サインの履歴の説明の直し.zip
cp root90/var/$PH/out/manifest.O53.json out/manifest.$PH.json
CI4T="ci4_c2shot.js ci4_c2shot2.js ci4_c2shotR.js ci4_reliefprobe.js rl_probe.js ci4_c2probe.js ci4_fix.js ci4_fix2.js ci4_k1.js ci4_k2.js ci4_k34.js ci4_k4v3.js ci4_ledger.js ci4_memo.js ci4_p2diag.js ci4_p3.js ci4_prof.js ci4_quick.js ci4_real.js ci4_ui.js ci4_ui2.js ci4_ui3.js ci4_ui4.js ci4_own.js ci4_own2.js x_ils1.js x_ils2.js x_ils3.js x_ils4.js x_ils5.js x_ils6.js off_innsave.js tip_ui.js"
PH=$PH HD=$HD TESTS="lib.js same_hl.js state_hash.js s3_lib.js heavy.sh inputs_protect.js inputs_scan.js safe_rm.sh mode_restore.js $CI4T" bash tools/pack_off_hl.sh 103 $Z > $W/pack103_1.log 2>&1 || true
D=out/off/103
[ -f $D/dot-npb.html ] || { echo "pack failed"; tail -5 $W/pack103_1.log; exit 1; }
cp $HD/ai-physics.js $D/headless/
# これまでの書類（納品102のものをそのまま）
for d in 物理P0 物理P1 物理P2 物理P3 物理P4 物理P5 物理P6 物理P6.1 物理XBH 物理P7 修正50_51 修正版S1_S2_S3 試験の結果 CI4第1段 CI4第1段.1 CI4第1段.2 CI4第1段.3 CI4第2段.1 CI4第2段.2a CI4第2段.2b 直し版RL1; do cp -r out/off/102/$d $D/; done
# CI4 第2段.2b-2
P=$D/CI4第2段.2b-2; mkdir -p $P/ソース $P/結果 $P/道具 $P/審査
cp "$REPO/CI4第2段.2b-2_報告.md" $P/CI4第2段.2b-2_報告.md
cp $W/CI4_S2_2b2_PLAN.md $P/CI4第2段.2b-2_計画.md
cp $W/mods_e4/tm_O53_99_zzci4a.js $P/ソース/
cp $HD/headless-api.js $P/ソース/headless-api.js
cp $R/diff_O57ze3_O57ze4.diff $P/ソース/HTMLの差_O57ze3_O57ze4.diff
diff -u $W/mods_e3/tm_O53_99_zzci4a.js $W/mods_e4/tm_O53_99_zzci4a.js > $P/ソース/モジュールの差_O57ze3_O57ze4.diff || true
diff -u headless152p/headless-api.js $HD/headless-api.js > $P/ソース/headless-apiの差_152p_152q.diff || true
diff -u headless152p/README.md $HD/README.md > $P/ソース/READMEの差_152p_152q.diff || true
cp $W/fix22b2.py $W/patch_hl3.js $W/build_ze4.sh $W/pack103.sh harness/ci4_own2.js harness/ci4_own.js $R/ci4e4_a.sh $R/ci4e4_b.sh $R/ci4e4_go.sh $R/ci4e4_c.sh $P/道具/
cp "$REPO"/道具/qcmp22.py $P/道具/
# 審査（G-T14）：審査役の返事（そのまま）と渡した指示・資料
cp -r "$REPO"/審査_2b2/* $P/審査/
# 結果（写真・大きいセーブ・写し・古いエンジンの試験用の写し oldeng は入れない）
(cd $R && find . -type f \( -name '*.json' -o -name '*.log' -o -name '*.out' -o -name '*.md' -o -name '*.diff' -o -name '*.sh' -o -name '*.txt' -o -name '*.py' \) -size -3M ! -path './oldeng/*' ! -path './oldeng2/*' ! -path '*_tmp/*' ! -path './b/qa_O57ze4/*' ! -name '*.save.json' ! -name '*state*.json' ! -name '*.in.json' -print0 | xargs -0 -I{} cp --parents {} $S/$P/結果/) || true
cp out/rerun/NOTES.md $P/結果/試験の進め方の記録.md
if grep -q 'r110 end' out/r110/started.txt 2>/dev/null; then mkdir -p $P/結果/r110; (cd out/r110 && find . -type f \( -name '*.json' -o -name '*.log' -o -name '*.out' -o -name '*.md' -o -name '*.txt' -o -name '*.sh' \) -size -3M ! -name '*.save.json' ! -name '*state*.json' ! -name '*.in.json' -print0 | xargs -0 -I{} cp --parents {} $S/$P/結果/r110/) || true
else printf '%s\n' "この版の全体の回帰試験（r110）は、この zip を作った時点（$(date +%H:%M)）でまだ終わっていませんでした（報告を見ること）。" > $P/結果/全体の回帰試験はまだ.txt; fi
cat > $D/はじめに読んでください.txt <<'EOF2'
納品103：CATCHER INTELLIGENCE 4.0 第2段.2b-2（自分の球団のサインの命令の説明と誤りの種類の直し）
- 遊ぶ版：dot-npb.html（O57ze4）。納品102（O57ze3）の CI4 のモジュールの、自分の球団のサインの履歴の説明の文と新しい欄（cut・gameAsked・gameFound）だけを変えた版です。画面・試合の処理・1035・乱数・セーブの形・既存のヘッドレスの命令の答えは変えていません（試験で確かめました）。
- ヘッドレス：headless/（headless152q）。getOwnBatterySign の誤りの文、getOwnSignHistory の誤りの種類（NOT_MY_TEAM・NOT_AVAILABLE）、README の最後の表を直しました。
- 報告：CI4第2段.2b-2/CI4第2段.2b-2_報告.md。**独立した審査 G-T14 は不合格（結論 fix・中 2 件：記録の範囲の説明と、行の req の説明が誤っていた）**。直しは次の版 第2段.2b-3（納品104の予定）。ほかの試験は合格（G-T5d は計画の誤りで不合格、対策の G-T5d-2 は合格。G-T8a・b は未確認、追加の G-T8c は合格）。全体の回帰試験 r110 は zip を作った時点で終わっていないことがあります：結果のフォルダの「…はまだ.txt」を見ること。
- これまでの書類（CI4 第1段〜第2段.2b、直し版 RL1 など）も入っています。
- 写真（canvas_qa）は納品103a の zip に分けました。
EOF2
(cd $D && sha256sum dot-npb.html headless/*.js headless/*.mjs > SHA256SUMS.txt)
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
# 写真：b/qa_O57ze4（canvas_qa）
DA=out/off/103a; rm -rf $DA; mkdir -p $DA/b
cp -r $R/b/qa_O57ze4 $DA/b/
printf '%s\n' "納品103（CI4 第2段.2b-2、O57ze4）の写真です。b/qa_O57ze4：canvas_qa（live・catcher・card、縦 390・360・320、dpr 2。G-T3）。この版は画面を変えていないので、ほかの写真はありません。報告は納品103の CI4第2段.2b-2/CI4第2段.2b-2_報告.md。" > $DA/はじめに読んでください.txt
ZA=dot-npb_103a_CI4第2段.2b-2_写真1.zip
rm -f out/off/$ZA; (cd $DA && zip -q -r -X "../$ZA" .)
printf '%s\n' "CI4 第2段.2b-2 の写真（canvas_qa）は、納品103a（deliveries/$ZA）にあります。" > $P/結果/写真はこちら.txt
(cd $D && zip -q -X "../$Z" "CI4第2段.2b-2/結果/写真はこちら.txt")
for z in $Z $ZA; do sz=$(stat -c %s out/off/$z); [ $sz -lt 95000000 ] || echo "TOO_BIG $z $sz"; ls -la out/off/$z | awk '{print $5, $9}'; done
du -sh $D $DA
grep -o "\"output_sha256\": \"[a-f0-9]*\"" out/manifest.$PH.json
