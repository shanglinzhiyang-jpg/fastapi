set -e
# 納品110：PITCH REASON GENERATION 2.0 の第1段 PRG-1 の報告だけ（遊ぶ版は入れない。独立した審査 P15 で重大の水増しが見つかり、直しは PRG-2 に入るため）。
# 書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。pack109.sh の写しから、遊ぶ版とヘッドレスを外し、書類を PRG2 だけにした。
# 使い方：bash deliveries/CI4/pack110.sh [r]   （r＝回帰試験あとの作りなおし。名前の「まえ」を「あと」にする）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
REPO=/home/user/fastapi/deliveries; C=$REPO/CI4
if [ "$1" = r ]; then Z=dot-npb_110_CI4_PRG2_PRG-1_報告だけ_回帰試験あと.zip; D=out/off/110r; else Z=dot-npb_110_CI4_PRG2_PRG-1_報告だけ_回帰試験まえ.zip; D=out/off/110; fi
[ -f $C/PRG2/納品110/はじめに読んでください.txt ] || { echo "はじめに読んでください.txt が無い"; exit 1; }
[ -e $D ] && { echo "$D がもうある（消さない。中を見てから決める）"; exit 1; }
mkdir -p $D/書類
(cd "$C" && find PRG2 -type f \( -name '*.md' -o -name '*.tsv' -o -name '*.txt' -o -name '*.json' \) -size -2M ! -path 'PRG2/納品*' -print0 | xargs -0 -I{} cp --parents {} $S/$D/書類/)
cp $C/pack110.sh $D/書類/
cp $C/PRG2/納品110/はじめに読んでください.txt $D/
(cd $D && find . -type f ! -name SHA256SUMS.txt -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS.txt)
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
mv out/off/$Z $REPO/$Z
ls -la $REPO/$Z
echo PACK110_DONE
