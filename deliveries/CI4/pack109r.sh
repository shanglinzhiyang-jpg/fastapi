set -e
# 納品109 の詰めなおし（P14＝全体の回帰試験 r131 の結果〔r130 と比べて新しい不合格 4〕を入れる。PRG2/CI4_PRG2_PLAN.md §6 P14）。pack109.sh の続き。pack109r.sh の写し。書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。
# ゲームとヘッドレスのファイルは変えない（out/off/109 を写して、書類と はじめに読んでください.txt だけを入れかえる。out/off/109 は消さない・書きかえない）。
# zip の名前を「回帰試験まえ」から「回帰試験あと」に変える（中身のゲームは同じ。SHA256SUMS.txt で確かめる）。
# 使い方：bash deliveries/CI4/pack109r.sh
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
REPO=/home/user/fastapi/deliveries; C=$REPO/CI4
Z0=dot-npb_109_CI4_PRG2_PRG-0_配球の理由の土台_回帰試験まえ.zip
Z=dot-npb_109_CI4_PRG2_PRG-0_配球の理由の土台_回帰試験あと.zip
[ -f out/off/109/dot-npb.html ] || { echo "out/off/109 が無い"; exit 1; }
[ -e out/off/109r ] && { echo "out/off/109r がもうある（消さない。中を見てから決める）"; exit 1; }
cp -a out/off/109 out/off/109r
D=out/off/109r; P=$D/書類
for d in PRG2 本体B 合わせ版_O57zg7 合わせ版_O57zg6 回帰_r116_r123 本体A 第3段; do
  [ -d "$C/$d" ] || continue
  (cd "$C" && find "$d" -type f \( -name '*.md' -o -name '*.tsv' -o -name '*.txt' \) -size -2M -print0 | xargs -0 -I{} cp --parents {} $S/$P/)
done
cp $C/新要素報告_納品109.md $C/新要素報告_納品108.md $P/
cp $C/pack109.sh $C/pack109r.sh $P/
cp $C/PRG2/納品109/はじめに読んでください.txt $D/
(cd $D && sha256sum dot-npb.html headless/*.js headless/*.mjs > SHA256SUMS.txt)
cmp out/off/109/SHA256SUMS.txt $D/SHA256SUMS.txt && echo "SAME_GAME_FILES（ゲームとヘッドレスは納品109 の1回目と同じ）"
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
mv out/off/$Z $REPO/$Z
ls -la $REPO/$Z; head -2 $D/SHA256SUMS.txt
echo PACK109R_DONE
