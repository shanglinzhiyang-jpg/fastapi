set -e
# 納品104：納品103 のあとに作った版を全部ふくむ遊ぶ版（O57zg2・第3段.2）と、ヘッドレス headless159（本体A-5 の記録の直し・2.2b-5 の README をふくむ）。
# ユーザーの指示「更新レポートをください」「レポート作成後は更新されたゲームをください」（2026-12-08）で作った。この版の全体の回帰試験はまだ（はじめに読んでください.txt と進み具合の報告に書いた）。
# 書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。pack98.sh の写しから、版の名前と書類を変えた。前の納品の書類（物理・第1段〜第2段.2b-2 など）は入れない（納品103 にある）。
# 使い方：bash deliveries/CI4/pack104.sh
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
REPO=/home/user/fastapi/deliveries; C=$REPO/CI4
PH=O57zg2; HD=headless159
Z=dot-npb_104_CI4第3段.2_本体B-1までをふくむ版_回帰試験まえ.zip
[ -f out/manifest.$PH.json ] || printf '{}\n' > out/manifest.$PH.json
PH=$PH HD=$HD TESTS="lib.js same_hl.js state_hash.js s3_lib.js heavy.sh inputs_protect.js inputs_scan.js safe_rm.sh mode_restore.js" bash tools/pack_off_hl.sh 104 $Z > $C/pack104_1.log 2>&1 || true
D=out/off/104
[ -f $D/dot-npb.html ] || { echo "pack failed"; tail -5 $C/pack104_1.log; exit 1; }
[ -f $HD/ai-physics.js ] && cp $HD/ai-physics.js $D/headless/
# 書類（md と小さい表だけ。写真・試験の生の出力は git の deliveries/CI4/ にある）
P=$D/書類; mkdir -p $P
cp $C/進み具合の報告_20261208_2.md $C/進み具合の報告_20261208.md $P/
for d in 第2段.2 第2段.2b4 第2段.2b5 第2段.2b6 第2段.2c 第2段.2c2 第2段.2c3 本体A 本体A-2 本体A-3 本体A-4 本体A-5 本体B 第3段 回帰_r116_r123 調べ_123; do
  [ -d "$C/$d" ] || continue
  (cd "$C" && find "$d" -type f \( -name '*.md' -o -name '*.tsv' -o -name '*.txt' \) -size -2M -print0 | xargs -0 -I{} cp --parents {} $S/$P/)
done
for d in 修正28-2 修正51-2; do [ -d "$REPO/$d" ] && (cd "$REPO" && find "$d" -type f \( -name '*.md' -o -name '*.tsv' -o -name '*.txt' \) -size -2M -print0 | xargs -0 -I{} cp --parents {} $S/$P/); done
cp $C/pack104.sh $P/
cat > $D/はじめに読んでください.txt <<'EOF2'
納品104：納品103 のあとに作った版を全部ふくむ版（CI4 第3段.2・本体B-1 まで）
- 遊ぶ版：dot-npb.html（O57zg2）。版の列：2.2b-3 → 2.2c-1 → 2.2b-4 → 本体A → A-2 → A-3 → 2.2c-2 → 第3段.1 → 本体A-4 → 修正28-2 → 2.2c-3 → 修正51-2 → 本体B-1 → 第3段.2。
- ヘッドレス：headless/（headless159）。第3段.2 の headless157 に、本体A-5 の記録の直し（headless-live.js）と 2.2b-5 の README を足した物。engine.js は headless157 と同じ物です。
- まず読む物：書類/進み具合の報告_20261208_2.md（合格・不合格・未確認・まだのことを、すべて書きました）。
- まだのこと（隠さずに）：
  - この版で、ゲーム全体の回帰試験（820 項目）はまだ回していません（順番待ち。r123）。
  - 第3段.2 の独立した審査は fix（確かめの足りない所が中 2）で、いま第3段.3 で確かめをやり直しています。
  - 本体A-5 の判定と審査はまだです。
  - 本体B-1-2（O57zg3）と第3段.4（O57zg4）は試験の途中なので入れていません。
- 試合の処理・捕手リードAI 1035 FINAL・乱数・セーブの形は変えていません（版ごとの試験で確かめました。報告の不合格・未確認を除く）。shadow の記録はメモリの中だけに置き、セーブには入りません。
- 前の納品の書類（物理・CI4 第1段〜第2段.2b-2 など）は納品103 にあります。写真と試験の生の出力は、git の deliveries/CI4/ の各版のフォルダにあります。
EOF2
(cd $D && sha256sum dot-npb.html headless/*.js headless/*.mjs > SHA256SUMS.txt)
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
mv out/off/$Z $REPO/$Z
ls -la $REPO/$Z; head -3 $D/SHA256SUMS.txt
echo PACK104_DONE
