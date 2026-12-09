set -e
# 納品114：PITCH REASON GENERATION 2.0 の第2段の直しの版 PRG-2.2（文の主張と記録の事実の照らし・代わりの文面 22。登録 1,384・意味コード 463）の遊ぶ版 O57zh4d と、ヘッドレス headless172d。土台は納品113 の O57zh4b・headless172b。
# ユーザーの指示「進めて」「ゲームとしてください」（2026-12-09）で、正式の試験の途中で出す（済んだ試験と、まだの試験〔列 A・A2・P8・P12・P14・P15 など〕は はじめに読んでください.txt と報告に書く。隠さない）。
# 計画は PRG2/CI4_PRG2_PLAN.md（D40〜D43）、報告は PRG2/CI4_PRG2_PRG22_報告.md。残りの試験のあとは引数 r で「試験あと」を作る（ゲームのファイルは同じ）。
# 書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。pack113.sh の写しから、版の名前と書類を変えた。はじめに読んでください.txt は PRG2/納品114/ の物を入れる。
# 使い方：bash deliveries/CI4/pack114.sh [r]
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
REPO=/home/user/fastapi/deliveries; C=$REPO/CI4
PH=O57zh4d; HD=headless172d
if [ "$1" = r ]; then Z=dot-npb_114_CI4_PRG2_PRG-2.2_配球の理由の照らし_試験あと.zip; N=114r; else Z=dot-npb_114_CI4_PRG2_PRG-2.2_配球の理由の照らし_試験途中.zip; N=114; fi
[ -f out/dot-npb.$PH.html ] && [ -f $HD/engine.js ] || { echo "版が無い"; exit 1; }
[ -f $C/PRG2/納品114/はじめに読んでください.txt ] || { echo "はじめに読んでください.txt が無い"; exit 1; }
[ -f $C/新要素報告_納品114.md ] || { echo "新要素報告_納品114.md が無い"; exit 1; }
[ -f out/manifest.$PH.json ] || cp root90/var/$PH/out/manifest.O53.json out/manifest.$PH.json
[ -e out/off/$N ] && { echo "out/off/$N がもうある（消さない。中を見てから決める）"; exit 1; }
PH=$PH HD=$HD TESTS="lib.js same_hl.js state_hash.js s3_lib.js heavy.sh inputs_protect.js inputs_scan.js safe_rm.sh mode_restore.js" bash tools/pack_off_hl.sh $N $Z > $C/pack${N}_1.log 2>&1 || true
D=out/off/$N
[ -f $D/dot-npb.html ] || { echo "pack failed"; tail -5 $C/pack${N}_1.log; exit 1; }
[ -f $HD/ai-physics.js ] && cp $HD/ai-physics.js $D/headless/
# 書類（md と小さい表だけ。写真・試験の生の出力は git の deliveries/CI4/ にある）
P=$D/書類; mkdir -p $P
cp $C/新要素報告_納品114.md $C/新要素報告_納品113.md $C/新要素報告_納品112.md $C/新要素報告_納品109.md $P/
for d in PRG2 本体B; do
  [ -d "$C/$d" ] || continue
  (cd "$C" && find "$d" -type f \( -name '*.md' -o -name '*.tsv' -o -name '*.txt' \) -size -2M -print0 | xargs -0 -I{} cp --parents {} $S/$P/)
done
cp $C/pack114.sh $P/
cp $C/PRG2/納品114/はじめに読んでください.txt $D/
(cd $D && sha256sum dot-npb.html headless/*.js headless/*.mjs > SHA256SUMS.txt)
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
mv out/off/$Z $REPO/$Z
ls -la $REPO/$Z; head -3 $D/SHA256SUMS.txt
echo PACK${N}_DONE
