set -e
# 納品106 の詰めなおし（T14＝全体の回帰試験 r128 の結果を入れる）。pack106.sh の続き。書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。
# ゲームとヘッドレスのファイルは変えない（out/off/106 を写して、書類と はじめに読んでください.txt だけを入れかえる。out/off/106 は消さない・書きかえない）。
# zip の名前を「回帰試験まえ」から「回帰試験あと」に変える（中身のゲームは同じ。SHA256SUMS.txt で確かめる）。
# 使い方：bash deliveries/CI4/pack106r.sh
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
REPO=/home/user/fastapi/deliveries; C=$REPO/CI4
Z0=dot-npb_106_CI4_本体B-2a_中央の要求の禁止_回帰試験まえ.zip
Z=dot-npb_106_CI4_本体B-2a_中央の要求の禁止_回帰試験あと.zip
[ -f out/off/106/dot-npb.html ] || { echo "out/off/106 が無い"; exit 1; }
[ -e out/off/106r ] && { echo "out/off/106r がもうある（消さない。中を見てから決める）"; exit 1; }
cp -a out/off/106 out/off/106r
D=out/off/106r; P=$D/書類
for d in 本体B 合わせ版_O57zg7 合わせ版_O57zg6 回帰_r116_r123 本体A 第3段; do
  [ -d "$C/$d" ] || continue
  (cd "$C" && find "$d" -type f \( -name '*.md' -o -name '*.tsv' -o -name '*.txt' \) -size -2M -print0 | xargs -0 -I{} cp --parents {} $S/$P/)
done
cp $C/新要素報告_納品106.md $P/
cp $C/pack106.sh $C/pack106r.sh $P/
cp $C/本体B/納品106/はじめに読んでください.txt $D/
(cd $D && sha256sum dot-npb.html headless/*.js headless/*.mjs > SHA256SUMS.txt)
cmp out/off/106/SHA256SUMS.txt $D/SHA256SUMS.txt && echo "SAME_GAME_FILES（ゲームとヘッドレスは納品106 の1回目と同じ）"
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
mv out/off/$Z $REPO/$Z
ls -la $REPO/$Z; head -2 $D/SHA256SUMS.txt
echo PACK106R_DONE
