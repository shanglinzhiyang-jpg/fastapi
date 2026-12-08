set -e
# 納品105：本体B-1-2（shadow の評価の直し）と第3段.4（列のキャッシュの直し）を1つにした遊ぶ版（合わせ版 O57zg6）と、ヘッドレス headless165（README は 2.2b-7 の headless163）。
# ユーザーの指示「できたものを納品してゲームとしてください」（2026-12-08）で作った。合わせ版の計画と試験は 合わせ版_O57zg6/。この版の全体の回帰試験はまだ（はじめに読んでください.txt に書いた）。
# 書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。pack104.sh の写しから、版の名前と書類を変えた。はじめに読んでください.txt は 合わせ版_O57zg6/ の物を入れる。
# 使い方：bash deliveries/CI4/pack105.sh
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
REPO=/home/user/fastapi/deliveries; C=$REPO/CI4
PH=O57zg6; HD=headless165
Z=dot-npb_105_CI4_本体B-1-2と第3段.4の合わせ版_回帰試験まえ.zip
[ -f out/dot-npb.$PH.html ] && [ -f $HD/engine.js ] || { echo "版が無い"; exit 1; }
[ -f $C/合わせ版_O57zg6/はじめに読んでください.txt ] || { echo "はじめに読んでください.txt が無い"; exit 1; }
[ -f out/manifest.$PH.json ] || cp root90/var/$PH/out/manifest.O53.json out/manifest.$PH.json
PH=$PH HD=$HD TESTS="lib.js same_hl.js state_hash.js s3_lib.js heavy.sh inputs_protect.js inputs_scan.js safe_rm.sh mode_restore.js" bash tools/pack_off_hl.sh 105 $Z > $C/pack105_1.log 2>&1 || true
D=out/off/105
[ -f $D/dot-npb.html ] || { echo "pack failed"; tail -5 $C/pack105_1.log; exit 1; }
[ -f $HD/ai-physics.js ] && cp $HD/ai-physics.js $D/headless/
# 書類（md と小さい表だけ。写真・試験の生の出力は git の deliveries/CI4/ にある）
P=$D/書類; mkdir -p $P
cp $C/新要素報告_納品105.md $P/ 2>/dev/null || true
cp $C/進み具合の報告_20261208_2.md $C/進み具合の報告_20261208.md $P/
for d in 合わせ版_O57zg6 本体A 本体B 第3段 第2段.2b6 第2段.2b7; do
  [ -d "$C/$d" ] || continue
  (cd "$C" && find "$d" -type f \( -name '*.md' -o -name '*.tsv' -o -name '*.txt' \) -size -2M -print0 | xargs -0 -I{} cp --parents {} $S/$P/)
done
cp $C/pack105.sh $P/
cp $C/合わせ版_O57zg6/はじめに読んでください.txt $D/
(cd $D && sha256sum dot-npb.html headless/*.js headless/*.mjs > SHA256SUMS.txt)
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
mv out/off/$Z $REPO/$Z
ls -la $REPO/$Z; head -3 $D/SHA256SUMS.txt
echo PACK105_DONE
