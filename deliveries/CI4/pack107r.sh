set -e
# 納品107 の詰めなおし（B2A2-T14＝全体の回帰試験 r129 の結果を入れる。r129 はディスクの空きが 0 の時間にかかり、5つの試験をやりなおした：本体B/CI4_BODY_B2a2_PLAN.md §4 D1）。pack107.sh の続き。pack106r.sh の写し。書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。
# ゲームとヘッドレスのファイルは変えない（out/off/107 を写して、書類と はじめに読んでください.txt だけを入れかえる。out/off/107 は消さない・書きかえない）。
# zip の名前を「回帰試験まえ」から「回帰試験あと」に変える（中身のゲームは同じ。SHA256SUMS.txt で確かめる）。
# 使い方：bash deliveries/CI4/pack107r.sh
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
REPO=/home/user/fastapi/deliveries; C=$REPO/CI4
Z0=dot-npb_107_CI4_本体B-2a-2_次の球の計画からも中央を外す_回帰試験まえ.zip
Z=dot-npb_107_CI4_本体B-2a-2_次の球の計画からも中央を外す_回帰試験あと.zip
[ -f out/off/107/dot-npb.html ] || { echo "out/off/107 が無い"; exit 1; }
[ -e out/off/107r ] && { echo "out/off/107r がもうある（消さない。中を見てから決める）"; exit 1; }
cp -a out/off/107 out/off/107r
D=out/off/107r; P=$D/書類
for d in 本体B 合わせ版_O57zg7 合わせ版_O57zg6 回帰_r116_r123 本体A 第3段; do
  [ -d "$C/$d" ] || continue
  (cd "$C" && find "$d" -type f \( -name '*.md' -o -name '*.tsv' -o -name '*.txt' \) -size -2M -print0 | xargs -0 -I{} cp --parents {} $S/$P/)
done
cp $C/新要素報告_納品107.md $C/新要素報告_納品106.md $P/
cp $C/pack107.sh $C/pack107r.sh $P/
cp $C/本体B/納品107/はじめに読んでください.txt $D/
(cd $D && sha256sum dot-npb.html headless/*.js headless/*.mjs > SHA256SUMS.txt)
cmp out/off/107/SHA256SUMS.txt $D/SHA256SUMS.txt && echo "SAME_GAME_FILES（ゲームとヘッドレスは納品107 の1回目と同じ）"
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
mv out/off/$Z $REPO/$Z
ls -la $REPO/$Z; head -2 $D/SHA256SUMS.txt
echo PACK107R_DONE
