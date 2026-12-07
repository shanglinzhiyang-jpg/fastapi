set -e
# 納品95：CATCHER INTELLIGENCE 4.0 第1段（読むだけの配球の記録と理由の監査）。版は O57zc8・headless152h（S3.1 の O57z4 ＋ CI4 のモジュール1つ）。
# 写真を入れると GitHub の1ファイル 100MB の上限を超えるので、写真は納品95a（dot-npb_95a_CI4第1段_写真.zip）に分ける。
# 2026-12-07 08:07 納品95a の README の場面 D の文を訂正した（詰めなおすときに入る）。
# 使い方：bash work/ci4/pack95.sh   （ゲームの版・ヘッドレス・結果の場所は下に固定）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
PH=O57zc8; HD=headless152h; W=work/ci4; K=out/ci4/k
Z=dot-npb_95_CI4第1段_配球の記録と理由の監査.zip
ZA=dot-npb_95a_CI4第1段_写真.zip
cp root90/var/$PH/out/manifest.O53.json out/manifest.$PH.json
# 試験の道具（harness から。.bak は入れない）：前の納品の共通の道具＋CI4 の道具
CI4T="ci4_c2shot.js ci4_c2shot2.js ci4_fix.js ci4_k1.js ci4_k2.js ci4_k34.js ci4_k4v3.js ci4_ledger.js ci4_memo.js ci4_p2diag.js ci4_p3.js ci4_prof.js ci4_quick.js ci4_real.js ci4_ui.js"
PH=$PH HD=$HD TESTS="lib.js same_hl.js state_hash.js s3_lib.js heavy.sh inputs_protect.js inputs_scan.js safe_rm.sh mode_restore.js $CI4T" bash tools/pack_off_hl.sh 95 $Z > $W/pack95_1.log 2>&1 || true
D=out/off/95
[ -f $D/dot-npb.html ] || { echo "pack failed"; tail -5 $W/pack95_1.log; exit 1; }
cp $HD/ai-physics.js $D/headless/
# これまでの書類（納品94のものをそのまま。修正版 S1・S2・S3 は報告・計画・ソースだけ。結果は納品94・94a の zip）
cp -r out/off/94/物理P0 out/off/94/物理P1 out/off/94/物理P2 out/off/94/物理P3 out/off/94/物理P4 out/off/94/物理P5 out/off/94/物理P6 out/off/94/物理P6.1 out/off/94/物理XBH out/off/94/物理P7 out/off/94/修正50_51 $D/
mkdir -p $D/修正版S1_S2_S3; (cd out/off/94/修正版S1_S2_S3 && cp -r ソース 修正版S1_報告.md 修正版S3_報告.md 報告の道具 計画 試験基盤 $S/$D/修正版S1_S2_S3/)
printf '%s\n' '修正版 S1・S2・S3 の試験の結果は、納品94（deliveries/dot-npb_94_修正版S3_1日の処理の完全な復旧.zip）の「修正版S1_S2_S3/結果」と、納品94a（deliveries/dot-npb_94a_修正版S1_保存と再開の再現性.zip）にあります。' 'この zip は GitHub の1ファイル 100MB の上限に収めるため、それを入れていません。' > $D/修正版S1_S2_S3/結果はこちら.txt
mkdir -p $D/試験の結果; printf '%s\n' '納品93までの試験の結果は、納品93の zip（deliveries/dot-npb_93_物理P7_操作.zip）の「試験の結果」のフォルダにあります。' '納品94の S1・S2・S3 の結果は納品94・94a の zip にあります。CI4 第1段の結果は「CI4第1段/結果」にあります。' > $D/試験の結果/README.txt
# CI4 第1段
P=$D/CI4第1段; mkdir -p $P/計画 $P/監査と台帳 $P/ソース/部品 $P/結果 $P/道具 $P/審査
cp $W/CI4_S1_REPORT_draft.md $P/CI4第1段_報告.md
cp "/home/user/fastapi/deliveries/計画/CI4_第1段_読むだけの配球の記録と理由の監査_計画と合格基準.md" $P/計画/
cp /home/user/fastapi/deliveries/CI4/CI4_AUDIT.md /home/user/fastapi/deliveries/CI4/CI4_AUDIT_MAP.tsv /home/user/fastapi/deliveries/CI4/CI4_TEST_LEDGER.tsv $P/監査と台帳/
cp $W/CI4_TEST_LEDGER_第1段.tsv $P/監査と台帳/   # 第1段の試験の結果から ci4_ledger.py で更新した台帳
cp $W/mods_c8/tm_O53_99_zzci4a.js $P/ソース/
cp $W/src/core_ci4.js $W/src/memo_ci4.js $W/src/trk_ci4.js $W/src/aud_ci4.js $W/build_mod.sh $P/ソース/部品/
cp $W/k5_O57z4_O57zc8.diff $P/ソース/HTMLの差_O57z4_O57zc8.diff
cp $W/k5.py $W/u2_data.py $W/ci4_ledger.py $P/道具/
# 審査（U-2）：前の2回の審査役の返事（そのまま）と、2回目の見なおしの返事、渡した元のデータの表
cp $W/review/*.md $P/審査/
for d in u2 u2b u2c; do [ -f $W/$d/data_c2.md ] && cp $W/$d/data_c2.md $P/審査/渡した表_$d.md; done
# 結果：出す版の k と全体の回帰試験 r103（写真・大きいセーブ・写しは入れない）、前の版の f・g・h・i・j は経過として JSON・ログだけ
copyres() { local src=$1 dst=$2; mkdir -p $dst; (cd $src && find . -type f \( -name '*.json' -o -name '*.log' -o -name '*.out' -o -name '*.md' -o -name '*.diff' -o -name '*.sh' -o -name '*.txt' \) -size -3M ! -path '*_tmp/*' ! -path '*/bp4_tmp/*' ! -name '*.save.json' ! -name '*state*.json' ! -name '*.in.json' -print0 | xargs -0 -I{} cp --parents {} $S/$dst/) || true; }
copyres $K $P/結果/k
if grep -q 'r103 end' out/r103/started.txt 2>/dev/null; then copyres out/r103 $P/結果/r103; else mkdir -p $P/結果/r103; cp out/r103/*.sh out/r103/started.txt $P/結果/r103/ 2>/dev/null || true; printf '%s\n' "全体の回帰試験 r103（O57zc8・headless152h）は、この zip を作った時点（$(date +%H:%M)）で実行中でした。結果はまだありません（報告 §3.1 の K-6 は未確認）。終わったら結果を足した版を出します。" > $P/結果/r103/実行中.txt; fi
for b in f g h_O57zc5_stopped i j; do [ -d out/ci4/$b ] && copyres out/ci4/$b $P/結果/経過_$b; done
cp out/ci4/*.sh $P/結果/ 2>/dev/null || true; cp out/ci4/*.out $P/結果/ 2>/dev/null || true
cp out/rerun/NOTES.md $P/結果/試験の進め方の記録.md
printf '%s\n' 'CI4 第1段の写真（球跡タブの配球の段・分析タブの5つの欄・canvas_qa）は、納品95a（deliveries/dot-npb_95a_CI4第1段_写真.zip）にあります。' > $P/結果/写真はこちら.txt
cat > $D/はじめに読んでください.txt <<'EOF2'
納品95：CATCHER INTELLIGENCE 4.0 第1段（読むだけの配球の記録と理由の監査）
- 遊ぶ版：dot-npb.html（O57zc8）。納品94（修正版 S3.1、O57z4）に、CI4 第1段のモジュール1つ（tm_O53_99_zzci4a.js）を足した版です。
- ヘッドレス：headless/（headless152h）。新しい読む命令 getLeadDictionary・getReasonAudit・getCenterStats・getCountTable・getBatteryTable。
- 報告：CI4第1段/CI4第1段_報告.md（合格・不合格・未確認をすべて書きました）。
- 写真は納品95a に分けました（GitHub の1ファイル 100MB の上限のため）。
EOF2
(cd $D && sha256sum dot-npb.html headless/*.js headless/*.mjs > SHA256SUMS.txt)
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
# 納品95a：写真
DA=out/off/95a; rm -rf $DA; mkdir -p $DA
for d in c2shot2 c2shot2_360 shots qa_O57zc8; do [ -d $K/$d ] && { mkdir -p $DA/$d; (cd $K/$d && find . -type f \( -name '*.png' -o -name '*.json' \) -size -3M -print0 | xargs -0 -I{} cp --parents {} $S/$DA/$d/); }; done
[ -d $K/c2shotD ] && { mkdir -p $DA/c2shotD; cp $K/c2shotD/*.json $DA/c2shotD/; }
printf '%s\n' '納品95（CI4 第1段、O57zc8）の写真です。報告は納品95の CI4第1段/CI4第1段_報告.md。' 'c2shot2・c2shot2_360：生中継の球跡タブの配球の段（O57zc8＝CI4 あり、O57z4＝CI4 なし）。名前は <版>_<場面>_<幅>_<0〜4>.png。' 'shots：分析タブに足した5つの欄。qa_O57zc8：canvas_qa の写真と report.json。c2shotD：場面 D を探した記録。写真の道具の不具合で試合が1球も始まっておらず、場面 D が無いことの根拠にはならない（2026-12-07 08:07 に訂正。報告 §3.3 の U-1）。' > $DA/README.txt
rm -f out/off/$ZA; (cd $DA && zip -q -r -X "../$ZA" .)
ls -la out/off/$Z out/off/$ZA; du -sh $D $P $DA
grep -o "\"output_sha256\": \"[a-f0-9]*\"" out/manifest.$PH.json
