set -e
# 修正版 S1（保存・再開の再現性）の版だけの納品（O57w・headless141）。2026-12-07。
# 遊ぶ版としては納品94（S3.1＝O57z4・headless147。S1・S2・S3 の直しが全部入っている）をすすめる。この zip は S1 の段階の動く版と、その試験の結果。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
PH=O57w; HD=headless141
Z=dot-npb_94a_修正版S1_保存と再開の再現性.zip
cp root90/var/$PH/out/manifest.O53.json out/manifest.$PH.json
PH=$PH HD=$HD TESTS="same_hl.js state_hash.js p7_a2.js p7_b.js p7_c.js p7_d.js p7_e4.js regcmp.py heavy.sh inputs_protect.js inputs_scan.js safe_rm.sh s1_b4.js s1_b6.js s1_base.js s1_dr.js s1_judge.js s1_meas.js s1_stat.js s1_z11.js s1_z7.js s1_z9.js s1_zh.js" bash tools/pack_off_hl.sh 94a $Z > work/s1/pack_s1_1.log 2>&1 || true
D=out/off/94a
[ -f $D/dot-npb.html ] || { echo "pack failed"; tail -5 work/s1/pack_s1_1.log; exit 1; }
[ -f $HD/ai-physics.js ] && cp $HD/ai-physics.js $D/headless/
P=$D/修正版S1; mkdir -p $P/計画 $P/ソース $P/結果/S1 $P/結果/r99 $P/試験基盤
cp work/s1/S1_REPORT_draft.md $P/修正版S1_報告.md
cp "/home/user/fastapi/deliveries/計画/S1_計画と合格基準.md" $P/計画/
cp -r /home/user/fastapi/deliveries/試験基盤/. $P/試験基盤/
cp work/s1/mods_s1/tm_O53_99_zzzzs1zh.js work/s1/mods_s1/tm_O53_99_zzzzs1dr.js $P/ソース/
cp work/s1/S1_JUDGE.json work/s1/s1_judge.out work/s1/s1_results.py $P/結果/S1/
(cd work/s1/t && find . -maxdepth 1 -type f \( -name '*.json' -o -name '*.log' \) -size -3M -print0 | xargs -0 -I{} cp {} $S/$P/結果/S1/) || true
# r99（S1 の版の全体の回帰）：JSON・ログだけ（写真と大きいセーブは入れない）。aborted_2300（止めた回）は入れない
(cd out/r99 && find . -type f \( -name '*.json' -o -name '*.log' -o -name '*.out' -o -name '*.md' -o -name '*.txt' \) -size -3M ! -path './aborted_2300/*' ! -path '*_tmp/*' ! -path '*/bp4_tmp/*' ! -name '*.save.json' ! -name '*state*.json' -print0 | xargs -0 -I{} cp --parents {} $S/$P/結果/r99/)
cp out/rerun/NOTES.md $P/結果/試験の進め方の記録.md
cp /home/user/fastapi/deliveries/作業の控え/復旧の記録.md $P/結果/作業が消えた件の復旧の記録.md
printf '%s\n' 'この zip は修正版 S1 の段階の版（O57w・headless141）です。' 'S1 の版には、S2 で見つけた前からある不具合2つ（ブラウザでセーブを開いたとき物理のモードの包みが入らない／ヘッドレスの AI DIRECT で版のちがう physics-v1 のセーブが試合なしで日が進む）が残っています。' '遊ぶ版としては、S1・S2・S3 の直しが全部入った納品94（dot-npb_94_修正版S3_1日の処理の完全な復旧.zip）をすすめます。' 'これまでの書類と試験の結果は納品93の zip にあります。' > $D/はじめに読んでください.txt
for f in $(find $P -type f); do case "$f" in *NOTES_S1_RUNS*|*NOTES_94*|*tables_r101f*) echo "消えた回のファイルが入った: $f"; exit 1;; esac; done
(cd $D && sha256sum dot-npb.html headless/*.js headless/*.mjs > SHA256SUMS.txt)
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
ls -la out/off/$Z; du -sh $D $P
grep -o "\"output_sha256\": \"[a-f0-9]*\"" out/manifest.$PH.json
