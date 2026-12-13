set -e
# 納品131：複数条件同時達成AI・第3世代の探索（searchVersion 3）。ゲーム O57zk2（変更なし）・headless179（zip の中では headless/。凍結した 177 に直し 11〈ダブルヘッダー〉と直し 12〈injWait、既定は切〉を足したもの）。
# pack130b.sh の写しから、版の名前・書類を変えた。
# 使い方：bash deliveries/納品131/pack131.sh
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
REPO=/home/user/fastapi/deliveries; C=$REPO/納品131
PH=O57zk2; HD=headless179; N=131; Z=dot-npb_131_複数条件同時達成AI_第3世代探索.zip
[ -f out/dot-npb.$PH.html ] && [ -f $HD/engine.js ] || { echo "版が無い"; exit 1; }
[ -e out/off/$N ] && { echo "out/off/$N がもうある（消さない。中を見てから決める）"; exit 1; }
PH=$PH HD=$HD TESTS="lib.js same_hl.js state_hash.js s3_lib.js heavy.sh inputs_protect.js inputs_scan.js safe_rm.sh mode_restore.js" bash tools/pack_off_hl.sh $N $Z > $C/pack${N}_1.log 2>&1 || true
D=out/off/$N
[ -f $D/dot-npb.html ] || { echo "pack failed"; tail -5 $C/pack${N}_1.log; exit 1; }
for f in ai-physics.js ai-trial.js headless-trial.js headless-campaign.js ai-campaign.js; do cp $HD/$f $D/headless/; done
P=$D/書類; mkdir -p $P
cp $C/新要素報告_納品131.md $C/設計と合格基準_納品131.md $C/データの分け方_納品131.md $C/設計の変更_納品131.md $C/pack131.sh $REPO/納品130b/新要素報告_納品130b.md $REPO/納品130b/設計と合格基準_納品130b.md $P/
mkdir -p $P/試験; (cd $C/作業中 && find . -type f -size -3M -print0 | xargs -0 -I{} cp --parents {} $S/$P/試験/)
cp $C/はじめに読んでください.txt $D/
(cd $D && find . -type f ! -name SHA256SUMS.txt -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS.txt)
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
mv out/off/$Z $REPO/$Z
ls -la $REPO/$Z; wc -l $D/SHA256SUMS.txt; grep -E " \./dot-npb.html| \./headless/(engine|headless-campaign)\.js" $D/SHA256SUMS.txt
echo PACK${N}_DONE
