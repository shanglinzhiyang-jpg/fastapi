set -e
# 納品108 の詰めなおし（B2A3-T12 の測りなおしと B2A3-T14＝全体の回帰試験 r130 の結果を入れる。比べの相手は r129m と r126：本体B/CI4_BODY_B2a3_PLAN.md §4 D1・D2）。pack108.sh の続き。pack107r.sh の写し。書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。
# ゲームとヘッドレスのファイルは変えない（out/off/108 を写して、書類と はじめに読んでください.txt だけを入れかえる。out/off/108 は消さない・書きかえない）。
# zip の名前を「回帰試験まえ」から「回帰試験あと」に変える（中身のゲームは同じ。SHA256SUMS.txt で確かめる）。
# 使い方：bash deliveries/CI4/pack108r.sh
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
REPO=/home/user/fastapi/deliveries; C=$REPO/CI4
Z0=dot-npb_108_CI4_本体B-2a-3_監督の指定の計画と比較の候補からも中央を外す_回帰試験まえ.zip
Z=dot-npb_108_CI4_本体B-2a-3_監督の指定の計画と比較の候補からも中央を外す_回帰試験あと.zip
[ -f out/off/108/dot-npb.html ] || { echo "out/off/108 が無い"; exit 1; }
[ -e out/off/108r ] && { echo "out/off/108r がもうある（消さない。中を見てから決める）"; exit 1; }
cp -a out/off/108 out/off/108r
D=out/off/108r; P=$D/書類
for d in 本体B 合わせ版_O57zg7 合わせ版_O57zg6 回帰_r116_r123 本体A 第3段; do
  [ -d "$C/$d" ] || continue
  (cd "$C" && find "$d" -type f \( -name '*.md' -o -name '*.tsv' -o -name '*.txt' \) -size -2M -print0 | xargs -0 -I{} cp --parents {} $S/$P/)
done
cp $C/新要素報告_納品108.md $C/新要素報告_納品107.md $P/
cp $C/pack108.sh $C/pack108r.sh $P/
cp $C/本体B/納品108/はじめに読んでください.txt $D/
(cd $D && sha256sum dot-npb.html headless/*.js headless/*.mjs > SHA256SUMS.txt)
cmp out/off/108/SHA256SUMS.txt $D/SHA256SUMS.txt && echo "SAME_GAME_FILES（ゲームとヘッドレスは納品108 の1回目と同じ）"
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
mv out/off/$Z $REPO/$Z
ls -la $REPO/$Z; head -2 $D/SHA256SUMS.txt
echo PACK108R_DONE
