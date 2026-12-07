set -e
# 納品102：CATCHER INTELLIGENCE 4.0 第2段.2b（ヘッドレスに読むだけの命令 getOwnSignHistory・getOwnBatterySign。自分の球団だけのサインの履歴〔候補9〕）。
# 版は O57ze3・headless152p（納品101の O57ze2・headless152o に、CI4 のモジュールの読むだけの枝 own と、ヘッドレスの命令2つだけを足した版。画面は変えていない）。
# 書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。work/ci4e/pack101.sh の写しから、版の名前・結果の場所・第2段.2b の書類を変えた。
# 写真（canvas_qa だけ、約 18MB）は納品102a の zip に分ける。これまでの書類は out/off/101 から写す（先に pack101.sh を回しておく）。
# 使い方：bash work/ci4e/pack102.sh
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
REPO=/home/user/fastapi/deliveries/CI4/第2段.2
PH=O57ze3; HD=headless152p; W=work/ci4e; R=out/ci4e3
Z=dot-npb_102_CI4第2段.2b_自分の球団だけのサインの履歴.zip
cp root90/var/$PH/out/manifest.O53.json out/manifest.$PH.json
CI4T="ci4_c2shot.js ci4_c2shot2.js ci4_c2shotR.js ci4_reliefprobe.js rl_probe.js ci4_c2probe.js ci4_fix.js ci4_fix2.js ci4_k1.js ci4_k2.js ci4_k34.js ci4_k4v3.js ci4_ledger.js ci4_memo.js ci4_p2diag.js ci4_p3.js ci4_prof.js ci4_quick.js ci4_real.js ci4_ui.js ci4_ui2.js ci4_ui3.js ci4_ui4.js ci4_own.js x_ils1.js x_ils2.js x_ils3.js x_ils4.js x_ils5.js x_ils6.js off_innsave.js tip_ui.js"
PH=$PH HD=$HD TESTS="lib.js same_hl.js state_hash.js s3_lib.js heavy.sh inputs_protect.js inputs_scan.js safe_rm.sh mode_restore.js $CI4T" bash tools/pack_off_hl.sh 102 $Z > $W/pack102_1.log 2>&1 || true
D=out/off/102
[ -f $D/dot-npb.html ] || { echo "pack failed"; tail -5 $W/pack102_1.log; exit 1; }
cp $HD/ai-physics.js $D/headless/
# これまでの書類（納品101のものをそのまま）
for d in 物理P0 物理P1 物理P2 物理P3 物理P4 物理P5 物理P6 物理P6.1 物理XBH 物理P7 修正50_51 修正版S1_S2_S3 試験の結果 CI4第1段 CI4第1段.1 CI4第1段.2 CI4第1段.3 CI4第2段.1 CI4第2段.2a 直し版RL1; do cp -r out/off/101/$d $D/; done
# CI4 第2段.2b
P=$D/CI4第2段.2b; mkdir -p $P/ソース $P/結果 $P/道具 $P/審査
cp "$REPO/CI4第2段.2b_報告.md" $P/CI4第2段.2b_報告.md
cp $W/CI4_S2_2b_PLAN.md $P/CI4第2段.2b_計画.md
cp $W/mods_e3/tm_O53_99_zzci4a.js $P/ソース/
cp $HD/headless-api.js $P/ソース/headless-api.js
cp $R/diff_O57ze2_O57ze3.diff $P/ソース/HTMLの差_O57ze2_O57ze3.diff
diff -u $W/mods_e2/tm_O53_99_zzci4a.js $W/mods_e3/tm_O53_99_zzci4a.js > $P/ソース/モジュールの差_O57ze2_O57ze3.diff || true
cp $W/hlapi_152o_152p.diff $P/結果/hlapi_152o_152p.diff
diff -u headless152o/README.md $HD/README.md > $P/ソース/READMEの差_152o_152p.diff || true
cp work/ci4/build_O57ze3.log $P/結果/build_O57ze3.log
cp $W/fix22b.py $W/patch_hl2.js $W/build_ze3.sh $W/pack102.sh harness/ci4_own.js $R/ci4e3_a.sh $R/ci4e3_b.sh $R/ci4e3_go.sh $P/道具/
cp "$REPO"/道具/qcmp22.py $P/道具/
# 審査（F-T12）：審査役の返事（そのまま）と渡した指示・資料
cp -r "$REPO"/審査_2b/* $P/審査/
# 結果（写真・大きいセーブ・写し・古いエンジンの試験用の写し oldeng は入れない）
(cd $R && find . -type f \( -name '*.json' -o -name '*.log' -o -name '*.out' -o -name '*.md' -o -name '*.diff' -o -name '*.sh' -o -name '*.txt' -o -name '*.py' \) -size -3M ! -path './oldeng/*' ! -path '*_tmp/*' ! -path './b/qa_O57ze3/*' ! -name '*.save.json' ! -name '*state*.json' ! -name '*.in.json' -print0 | xargs -0 -I{} cp --parents {} $S/$P/結果/) || true
cp out/rerun/NOTES.md $P/結果/試験の進め方の記録.md
if grep -q 'r109 end' out/r109/started.txt 2>/dev/null; then mkdir -p $P/結果/r109; (cd out/r109 && find . -type f \( -name '*.json' -o -name '*.log' -o -name '*.out' -o -name '*.md' -o -name '*.txt' -o -name '*.sh' \) -size -3M ! -name '*.save.json' ! -name '*state*.json' ! -name '*.in.json' -print0 | xargs -0 -I{} cp --parents {} $S/$P/結果/r109/) || true
else printf '%s\n' "この版の全体の回帰試験（r109）は、この zip を作った時点（$(date +%H:%M)）でまだ終わっていませんでした（報告を見ること）。" > $P/結果/全体の回帰試験はまだ.txt; fi
cat > $D/はじめに読んでください.txt <<'EOF2'
納品102：CATCHER INTELLIGENCE 4.0 第2段.2b（ヘッドレスから、自分の球団のサインの履歴だけを読む命令）
- 遊ぶ版：dot-npb.html（O57ze3）。納品101（O57ze2）の CI4 のモジュールに、読むだけの枝 own を足しただけの版です。画面・試合の処理・1035・乱数・セーブの形・既存のヘッドレスの命令の答えは変えていません（試験で確かめました。報告を見ること）。
- ヘッドレス：headless/（headless152p）。新しい命令 getOwnSignHistory（自分の球団の試合で、自分の球団が守った球の行だけ）と getOwnBatterySign（いつも NOT_READY）。使い方は headless/README.md の最後の表。
- 報告：CI4第2段.2b/CI4第2段.2b_報告.md（合格・不合格・未確認をすべて書きました。独立した審査 F-T12 は合格〔軽い指摘 8 件は報告 §3.3。getOwnBatterySign の誤りの文の「（試合は1試合単位で進む）」は生中継の最中には正しくないので、次の版 第2段.2b-2 で直します〕。全体の回帰試験 r109 は zip を作った時点で終わっていないことがあります：結果のフォルダの「…はまだ.txt」を見ること）。計画と合格の基準：CI4第2段.2b/CI4第2段.2b_計画.md（試験の前に書いたもの）。
- これまでの書類（CI4 第1段〜第2段.2a、直し版 RL1 など）も入っています。
- 写真（canvas_qa）は納品102a の zip に分けました。
EOF2
(cd $D && sha256sum dot-npb.html headless/*.js headless/*.mjs > SHA256SUMS.txt)
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
# 写真：b/qa_O57ze3（canvas_qa）
DA=out/off/102a; rm -rf $DA; mkdir -p $DA/b
cp -r $R/b/qa_O57ze3 $DA/b/
printf '%s\n' "納品102（CI4 第2段.2b、O57ze3）の写真です。b/qa_O57ze3：canvas_qa（live・catcher・card、縦 390・360・320、dpr 2。F-T3）。この版は画面を変えていないので、ほかの写真はありません。報告は納品102の CI4第2段.2b/CI4第2段.2b_報告.md。" > $DA/はじめに読んでください.txt
ZA=dot-npb_102a_CI4第2段.2b_写真1.zip
rm -f out/off/$ZA; (cd $DA && zip -q -r -X "../$ZA" .)
printf '%s\n' "CI4 第2段.2b の写真（canvas_qa）は、納品102a（deliveries/$ZA）にあります。" > $P/結果/写真はこちら.txt
(cd $D && zip -q -X "../$Z" "CI4第2段.2b/結果/写真はこちら.txt")
for z in $Z $ZA; do sz=$(stat -c %s out/off/$z); [ $sz -lt 95000000 ] || echo "TOO_BIG $z $sz"; ls -la out/off/$z | awk '{print $5, $9}'; done
du -sh $D $DA
grep -o "\"output_sha256\": \"[a-f0-9]*\"" out/manifest.$PH.json
