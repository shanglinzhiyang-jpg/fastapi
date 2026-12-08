set -e
# 納品109：PITCH REASON GENERATION 2.0 の第0段 PRG-0（配球の理由の土台。文面はまだ足さない）の遊ぶ版 O57zh2a と、ヘッドレス headless170a。
# ユーザーの指示「B-2a-2による中央要求禁止の残存問題の修正後、PITCH REASON GENERATION 2.0を次の優先開発としてください」（2026-12-08）。計画は PRG2/CI4_PRG2_PLAN.md、報告は PRG2/CI4_PRG2_PRG0_報告.md。
# この版の全体の回帰試験（P14・r131）は、納品のときにまだ終わっていないので、はじめに読んでください.txt に「まだ」と書いた（隠さない）。
# 書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。pack108.sh の写しから、版の名前と書類を変えた。はじめに読んでください.txt は PRG2/納品109/ の物を入れる。
# 使い方：bash deliveries/CI4/pack109.sh
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
REPO=/home/user/fastapi/deliveries; C=$REPO/CI4
PH=O57zh2a; HD=headless170a
Z=dot-npb_109_CI4_PRG2_PRG-0_配球の理由の土台_回帰試験まえ.zip
[ -f out/dot-npb.$PH.html ] && [ -f $HD/engine.js ] || { echo "版が無い"; exit 1; }
[ -f $C/PRG2/納品109/はじめに読んでください.txt ] || { echo "はじめに読んでください.txt が無い"; exit 1; }
[ -f $C/新要素報告_納品109.md ] || { echo "新要素報告_納品109.md が無い"; exit 1; }
[ -f out/manifest.$PH.json ] || cp root90/var/$PH/out/manifest.O53.json out/manifest.$PH.json
[ -e out/off/109 ] && { echo "out/off/109 がもうある（消さない。中を見てから決める）"; exit 1; }
PH=$PH HD=$HD TESTS="lib.js same_hl.js state_hash.js s3_lib.js heavy.sh inputs_protect.js inputs_scan.js safe_rm.sh mode_restore.js" bash tools/pack_off_hl.sh 109 $Z > $C/pack109_1.log 2>&1 || true
D=out/off/109
[ -f $D/dot-npb.html ] || { echo "pack failed"; tail -5 $C/pack109_1.log; exit 1; }
[ -f $HD/ai-physics.js ] && cp $HD/ai-physics.js $D/headless/
# 書類（md と小さい表だけ。写真・試験の生の出力は git の deliveries/CI4/ にある）
P=$D/書類; mkdir -p $P
cp $C/新要素報告_納品109.md $C/新要素報告_納品108.md $P/
cp $C/進み具合の報告_20261208_2.md $C/進み具合の報告_20261208.md $P/
for d in PRG2 本体B 合わせ版_O57zg7 合わせ版_O57zg6 回帰_r116_r123 本体A 第3段; do
  [ -d "$C/$d" ] || continue
  (cd "$C" && find "$d" -type f \( -name '*.md' -o -name '*.tsv' -o -name '*.txt' \) -size -2M -print0 | xargs -0 -I{} cp --parents {} $S/$P/)
done
cp $C/pack109.sh $P/
cp $C/PRG2/納品109/はじめに読んでください.txt $D/
(cd $D && sha256sum dot-npb.html headless/*.js headless/*.mjs > SHA256SUMS.txt)
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
mv out/off/$Z $REPO/$Z
ls -la $REPO/$Z; head -3 $D/SHA256SUMS.txt
echo PACK109_DONE
