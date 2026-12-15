set -e
# 納品133：探索の版 5（searchVersion 5）。ゲーム O57zk2（変更なし）・headless181（zip の中では headless/。180 に patch_v5・v5b・v5c・v5e・docs_v5 を足したもの。作り方は 作業中/patch/mk_hl181.sh）。
# pack132.sh の写しから、版の名前・書類を変えた。
# 使い方：bash deliveries/納品133/pack133.sh
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
REPO=/home/user/fastapi/deliveries; C=$REPO/納品133
PH=O57zk2; HD=headless181; N=${N:-133}; Z=${Z:-dot-npb_133_探索の版5.zip}  # 途中版は N・Z を変えて流す
[ -f out/dot-npb.$PH.html ] && [ -f $HD/engine.js ] || { echo "版が無い"; exit 1; }
[ -e out/off/$N ] && { echo "out/off/$N がもうある（消さない。中を見てから決める）"; exit 1; }
PH=$PH HD=$HD TESTS="lib.js same_hl.js state_hash.js s3_lib.js heavy.sh inputs_protect.js inputs_scan.js safe_rm.sh mode_restore.js" bash tools/pack_off_hl.sh $N $Z > $C/pack${N}_1.log 2>&1 || true
D=out/off/$N
[ -f $D/dot-npb.html ] || { echo "pack failed"; tail -5 $C/pack${N}_1.log; exit 1; }
for f in ai-physics.js ai-trial.js headless-trial.js headless-campaign.js ai-campaign.js; do cp $HD/$f $D/headless/; done
P=$D/書類; mkdir -p $P
cp $C/新要素報告_納品133.md $C/設計と合格基準_納品133.md $C/データの分け方_納品133.md $C/ASC設計書_納品133.md $C/pack133.sh $REPO/納品132/新要素報告_納品132.md $REPO/納品132/設計と合格基準_納品132.md $REPO/納品132/ASC設計書_納品132.md $P/
mkdir -p $P/試験; (cd $C/作業中 && find . -type f -size -3M -print0 | xargs -0 -I{} cp --parents {} $S/$P/試験/)
cp $C/はじめに読んでください.txt $D/
(cd $D && find . -type f ! -name SHA256SUMS.txt -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS.txt)
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
mv out/off/$Z $REPO/$Z
ls -la $REPO/$Z; wc -l $D/SHA256SUMS.txt; grep -E " \./dot-npb.html| \./headless/(engine|headless-campaign)\.js" $D/SHA256SUMS.txt
echo PACK${N}_DONE
