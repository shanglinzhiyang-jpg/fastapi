set -e
# 納品130：複数条件同時達成AI（キャンペーン）。ゲーム O57zk2（変更なし）・headless174f（雨天中止の直しを入れた v6。zip の中では headless/）。
# pack129.sh の写しから、版の名前・足すファイル・書類を変え、sha256 を全ファイルにした。
# 使い方：bash deliveries/納品130/pack130.sh
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
REPO=/home/user/fastapi/deliveries; C=$REPO/納品130
PH=O57zk2; HD=headless174f; N=130; Z=dot-npb_130_複数条件同時達成AI.zip
[ -f out/dot-npb.$PH.html ] && [ -f $HD/engine.js ] || { echo "版が無い"; exit 1; }
[ -e out/off/$N ] && { echo "out/off/$N がもうある（消さない。中を見てから決める）"; exit 1; }
PH=$PH HD=$HD TESTS="lib.js same_hl.js state_hash.js s3_lib.js heavy.sh inputs_protect.js inputs_scan.js safe_rm.sh mode_restore.js" bash tools/pack_off_hl.sh $N $Z > $C/pack${N}_1.log 2>&1 || true
D=out/off/$N
[ -f $D/dot-npb.html ] || { echo "pack failed"; tail -5 $C/pack${N}_1.log; exit 1; }
for f in ai-physics.js ai-trial.js headless-trial.js headless-campaign.js ai-campaign.js; do cp $HD/$f $D/headless/; done
P=$D/書類; mkdir -p $P
cp $C/新要素報告_納品130.md $C/設計と合格基準_納品130.md $C/pack130.sh $P/
mkdir -p $P/試験; (cd $C/作業中/試験 && find . -type f -size -3M -print0 | xargs -0 -I{} cp --parents {} $S/$P/試験/)
cp $C/はじめに読んでください.txt $D/
(cd $D && find . -type f ! -name SHA256SUMS.txt -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS.txt)
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
mv out/off/$Z $REPO/$Z
ls -la $REPO/$Z; wc -l $D/SHA256SUMS.txt; grep -E " \./dot-npb.html| \./headless/(engine|headless-campaign)\.js" $D/SHA256SUMS.txt
echo PACK${N}_DONE
