set -e
# 納品94：修正版 S3（1日の処理の完全な復旧）の優先修正版。S1・S2 の直しもこの版に入っている。
# 使い方：PH=O57z4 HD=headless147 bash work/s3/pack94.sh   （S3.1 が不合格なら PH=O57z3 HD=headless146）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
PH=${PH:?PH}; HD=${HD:?HD}
Z=dot-npb_94_修正版S3_1日の処理の完全な復旧.zip
W=work/s3
cp root90/var/$PH/out/manifest.O53.json out/manifest.$PH.json
PH=$PH HD=$HD TESTS="lib.js same_hl.js state_hash.js bp4_tx.js bp4_ui.js bp4_commit.js bp2_api.js p7_a2.js p7_b.js p7_c.js p7_d.js p7_e4.js d1_tags.js s2_open.js s2_mode.js s2_h1.js s2_u4diag.js mode_restore.js s3_lib.js s3_browser.js s3_hl_a.js s3_hl_a3.js s3_fault_hl.js s3_review_hl.js s3_review_br.js s3_b30.js s3_e3.js s3_g9.js s3_shots.js s3_idle.js s3_31.js s3_bp4rec.js s3_tables.js s3_a1xdiag.js s3_b4diag.js s3_g4diag.js s3_e2diag.js s3_wkdiag.js p7_eqfx.js s3_x.js s3_x1b.js s3_x1c.js s3_x6.js s3_x1diag.js s3_a3hdiag.js mode_restore_bpdiag.js s3_x6diag.js regcmp.py heavy.sh inputs_protect.js inputs_scan.js safe_rm.sh s1_b4.js s1_b6.js s1_base.js s1_dr.js s1_judge.js s1_meas.js s1_stat.js s1_z11.js s1_z7.js s1_z9.js s1_zh.js" bash tools/pack_off_hl.sh 94 $Z > $W/pack94_1.log 2>&1 || true
D=out/off/94
[ -f $D/dot-npb.html ] || { echo "pack failed"; tail -5 $W/pack94_1.log; exit 1; }
cp $HD/ai-physics.js $D/headless/
# これまでの書類（納品93のものをそのまま）
cp -r out/off/93/物理P0 out/off/93/物理P1 out/off/93/物理P2 out/off/93/物理P3 out/off/93/物理P4 out/off/93/物理P5 out/off/93/物理P6 out/off/93/物理P6.1 out/off/93/物理XBH out/off/93/物理P7 out/off/93/修正50_51 $D/
# 2026-12-07 06:50 GitHub の1ファイル 100MB の上限を超えたので（133MB）、納品93までの試験の結果（52MB）はこの zip に入れない。納品93の zip（deliveries/dot-npb_93_物理P7_操作.zip）の「試験の結果」にそのまま入っている
mkdir -p $D/試験の結果; printf '%s\n' '納品93までの試験の結果は、納品93の zip（deliveries/dot-npb_93_物理P7_操作.zip）の「試験の結果」のフォルダにあります。' 'この zip は GitHub の1ファイル 100MB の上限に入れるため、同じものを入れていません（中身は変えていません）。' '修正版 S1・S2・S3 の結果は「修正版S1_S2_S3/結果」にあります。' > $D/試験の結果/README.txt
# 修正版 S1・S2・S3
P=$D/修正版S1_S2_S3; mkdir -p $P/計画 $P/ソース/S1 $P/ソース/S2 $P/ソース/S3 $P/ソース/S3.1 $P/ソース/ヘッドレス $P/結果 $P/試験基盤
cp $W/S3_REPORT.md $P/修正版S3_報告.md
cp work/s1/S1_REPORT_draft.md $P/修正版S1_報告.md   # S1 の報告（判定は harness/s1_judge.js の出力 work/s1/S1_JUDGE.json）
for f in S1_計画と合格基準.md 修正版S2_未知のモードの停止_計画と合格基準.md 修正版S3_1日の処理の完全な復旧_計画と合格基準.md; do cp "/home/user/fastapi/deliveries/計画/$f" $P/計画/; done
cp -r /home/user/fastapi/deliveries/試験基盤/. $P/試験基盤/
mkdir -p $P/報告の道具; cp work/s3/s3_idtable.py work/s3/regen.sh work/s3/assemble.sh $P/報告の道具/   # 報告の表は結果の JSON から自動で作った（基準は数えるだけ）
cp work/s1/mods_s1/tm_O53_99_zzzzs1zh.js work/s1/mods_s1/tm_O53_99_zzzzs1dr.js $P/ソース/S1/
cp work/s2/mods_s2/tm_O53_99_zzzcshadow.js work/s2/mods_s2/tm_O53_99_zzzftx.js work/s2/mods_s2/tm_O53_99_zzzzz2open.js $P/ソース/S2/
cp work/s3/mods_s3d/tm_O53_99_zzzzz3day.js work/s3/mods_s3d/tm_O53_99_zzzzz4arc.js $P/ソース/S3/
cp work/s3/mods_s3e/tm_O53_99_zzzzz3day.js $P/ソース/S3.1/
cp $HD/headless-api.js $HD/headless-live.js $P/ソース/ヘッドレス/
(diff -u headless141/headless-api.js $HD/headless-api.js; diff -u headless141/headless-live.js $HD/headless-live.js) > $P/ソース/ヘッドレス/S1からの差.diff || true
diff -u work/s3/mods_s3d/tm_O53_99_zzzzz3day.js work/s3/mods_s3e/tm_O53_99_zzzzz3day.js > $P/ソース/S3.1/S3からの差.diff || true
[ -f out/s31/d4_O57z3_O57z4.diff ] && cp out/s31/d4_O57z3_O57z4.diff $P/ソース/S3.1/HTMLの差_O57z3_O57z4.diff
# 結果（大きいセーブと写しは入れない）
for d in out/r101f out/s31 out/r102; do [ -d $d ] || continue; b=$(basename $d); mkdir -p $P/結果/$b
  NP=(); [ $b = r102 ] && NP=(! -name '*.png')   # 2026-12-07 06:52 r102 の写真（約 35MB、全体の回帰の画面の写真）は入れない（100MB の上限）。判定は JSON・ログにある
  (cd $d && find . -type f \( -name '*.json' -o -name '*.log' -o -name '*.out' -o -name '*.md' -o -name '*.png' -o -name '*.diff' -o -name '*.sh' \) -size -3M "${NP[@]}" ! -path '*_tmp/*' ! -path '*/bp4_tmp/*' ! -name '*.save.json' ! -name '*state*.json' -print0 | xargs -0 -I{} cp --parents {} $S/$P/結果/$b/); done
mkdir -p $P/結果/S1; (cd work/s1/t && find . -maxdepth 1 -type f \( -name '*.json' -o -name '*.log' \) -size -3M -print0 | xargs -0 -I{} cp {} $S/$P/結果/S1/) || true
cp work/s1/S1_JUDGE.json work/s1/s1_judge.out work/s1/s1_results.py $P/結果/S1/
# 試験の進め方の記録（2026-12-06 22:55 からの測りなおしの記録）と、作業が消えた件の復旧の記録。消えた回の数字の入ったファイル（work/s2/NOTES_94.md など）は入れない
cp out/rerun/NOTES.md $P/結果/試験の進め方の記録.md
cp /home/user/fastapi/deliveries/作業の控え/復旧の記録.md $P/結果/作業が消えた件の復旧の記録.md
for f in $(find $P -type f); do case "$f" in *NOTES_94*|*tables_r101f*|*r101z3*) echo "消えた回のファイルが入った: $f"; exit 1;; esac; done
(cd $D && sha256sum dot-npb.html headless/*.js headless/*.mjs > SHA256SUMS.txt)
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
ls -la out/off/$Z; du -sh $D $P
grep -o "\"output_sha256\": \"[a-f0-9]*\"" out/manifest.$PH.json
