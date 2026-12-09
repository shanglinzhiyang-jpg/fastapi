set -e
# 納品112：本体B-2a-6（B-2a-4 の審査の軽い直し）と本体B-2a-7（strict の説明の文を窓の 3 行に収める）を合わせた遊ぶ版 O57zh3f と、ヘッドレス headless171f。
# 計画は 本体B/CI4_BODY_B2a6_PLAN.md・CI4_BODY_B2a7_PLAN.md、報告は 本体B/CI4本体B-2a-6_報告.md・CI4本体B-2a-7_報告.md。
# 全体の回帰試験（B-2a-7 の T5・r135）が終わる前に出すときは、はじめに読んでください.txt に「まだ」と書く（隠さない）。r135 のあとは引数 r で「回帰試験あと」を作る。
# 書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。pack109.sh の写しから、版の名前と書類を変えた。はじめに読んでください.txt は 本体B/納品112/ の物を入れる。
# 使い方：bash deliveries/CI4/pack112.sh [r]
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
REPO=/home/user/fastapi/deliveries; C=$REPO/CI4
PH=O57zh3f; HD=headless171f
if [ "$1" = r ]; then Z=dot-npb_112_CI4_本体B-2a-6と7_strictの説明の直し_回帰試験あと.zip; N=112r; else Z=dot-npb_112_CI4_本体B-2a-6と7_strictの説明の直し_回帰試験まえ.zip; N=112; fi
[ -f out/dot-npb.$PH.html ] && [ -f $HD/engine.js ] || { echo "版が無い"; exit 1; }
[ -f $C/本体B/納品112/はじめに読んでください.txt ] || { echo "はじめに読んでください.txt が無い"; exit 1; }
[ -f $C/新要素報告_納品112.md ] || { echo "新要素報告_納品112.md が無い"; exit 1; }
[ -f out/manifest.$PH.json ] || cp root90/var/$PH/out/manifest.O53.json out/manifest.$PH.json
[ -e out/off/$N ] && { echo "out/off/$N がもうある（消さない。中を見てから決める）"; exit 1; }
PH=$PH HD=$HD TESTS="lib.js same_hl.js state_hash.js s3_lib.js heavy.sh inputs_protect.js inputs_scan.js safe_rm.sh mode_restore.js" bash tools/pack_off_hl.sh $N $Z > $C/pack${N}_1.log 2>&1 || true
D=out/off/$N
[ -f $D/dot-npb.html ] || { echo "pack failed"; tail -5 $C/pack${N}_1.log; exit 1; }
[ -f $HD/ai-physics.js ] && cp $HD/ai-physics.js $D/headless/
# 書類（md と小さい表だけ。写真・試験の生の出力は git の deliveries/CI4/ にある）
P=$D/書類; mkdir -p $P
cp $C/新要素報告_納品112.md $C/新要素報告_納品109.md $P/
for d in 本体B PRG2; do
  [ -d "$C/$d" ] || continue
  (cd "$C" && find "$d" -type f \( -name '*.md' -o -name '*.tsv' -o -name '*.txt' \) -size -2M -print0 | xargs -0 -I{} cp --parents {} $S/$P/)
done
cp $C/pack112.sh $P/
cp $C/本体B/納品112/はじめに読んでください.txt $D/
(cd $D && sha256sum dot-npb.html headless/*.js headless/*.mjs > SHA256SUMS.txt)
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
mv out/off/$Z $REPO/$Z
ls -la $REPO/$Z; head -3 $D/SHA256SUMS.txt
echo PACK${N}_DONE
