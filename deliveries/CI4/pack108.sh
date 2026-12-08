set -e
# 納品108：本体B-2a-3（strict で監督の指定の判断の次の球の計画と、比較モデルの候補からも中央を外す。審査 B2A2-T15 の軽の指摘の直し）の遊ぶ版 O57zh1 と、ヘッドレス headless169。
# ユーザーの指示「B-2aの実装を最優先にしてよい できたら納品して更新したゲームをください」（2026-12-08）で作った。計画は 本体B/CI4_BODY_B2a3_PLAN.md、報告は 本体B/CI4本体B-2a-3_報告.md。
# この版の全体の回帰試験（B2A3-T14・r130）は、納品のときにまだ終わっていなければ、はじめに読んでください.txt に「まだ」と書く（隠さない）。
# 書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。pack107.sh の写しから、版の名前と書類を変えた。はじめに読んでください.txt は 本体B/納品108/ の物を入れる。
# 使い方：bash deliveries/CI4/pack108.sh
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
REPO=/home/user/fastapi/deliveries; C=$REPO/CI4
PH=O57zh1; HD=headless169
Z=dot-npb_108_CI4_本体B-2a-3_監督の指定の計画と比較の候補からも中央を外す_回帰試験まえ.zip
[ -f out/dot-npb.$PH.html ] && [ -f $HD/engine.js ] || { echo "版が無い"; exit 1; }
[ -f $C/本体B/納品108/はじめに読んでください.txt ] || { echo "はじめに読んでください.txt が無い"; exit 1; }
[ -f $C/新要素報告_納品108.md ] || { echo "新要素報告_納品108.md が無い"; exit 1; }
[ -f out/manifest.$PH.json ] || cp root90/var/$PH/out/manifest.O53.json out/manifest.$PH.json
[ -e out/off/108 ] && { echo "out/off/108 がもうある（消さない。中を見てから決める）"; exit 1; }
PH=$PH HD=$HD TESTS="lib.js same_hl.js state_hash.js s3_lib.js heavy.sh inputs_protect.js inputs_scan.js safe_rm.sh mode_restore.js" bash tools/pack_off_hl.sh 108 $Z > $C/pack108_1.log 2>&1 || true
D=out/off/108
[ -f $D/dot-npb.html ] || { echo "pack failed"; tail -5 $C/pack108_1.log; exit 1; }
[ -f $HD/ai-physics.js ] && cp $HD/ai-physics.js $D/headless/
# 書類（md と小さい表だけ。写真・試験の生の出力は git の deliveries/CI4/ にある）
P=$D/書類; mkdir -p $P
cp $C/新要素報告_納品108.md $C/新要素報告_納品107.md $C/新要素報告_納品106.md $P/
cp $C/進み具合の報告_20261208_2.md $C/進み具合の報告_20261208.md $P/
for d in 本体B 合わせ版_O57zg7 合わせ版_O57zg6 回帰_r116_r123 本体A 第3段; do
  [ -d "$C/$d" ] || continue
  (cd "$C" && find "$d" -type f \( -name '*.md' -o -name '*.tsv' -o -name '*.txt' \) -size -2M -print0 | xargs -0 -I{} cp --parents {} $S/$P/)
done
cp $C/pack108.sh $P/
cp $C/本体B/納品108/はじめに読んでください.txt $D/
(cd $D && sha256sum dot-npb.html headless/*.js headless/*.mjs > SHA256SUMS.txt)
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
mv out/off/$Z $REPO/$Z
ls -la $REPO/$Z; head -3 $D/SHA256SUMS.txt
echo PACK108_DONE
