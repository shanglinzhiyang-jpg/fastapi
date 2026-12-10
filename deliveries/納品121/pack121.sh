set -e
# 納品121：強打者の飛距離をレジェンドOB（選手のID）と再現チームの選手にだけ当てはめる版 O57zi7・headless173h。
# pack120.sh の写しから、版の名前と書類を変えた。試験あとは引数 r。
# 使い方：bash deliveries/納品121/pack121.sh [r]
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
REPO=/home/user/fastapi/deliveries; C=$REPO/納品121
PH=O57zi7; HD=headless173h
if [ "$1" = r ]; then Z=dot-npb_121_強打者の飛距離_レジェンドOB_試験あと.zip; N=121r; else Z=dot-npb_121_強打者の飛距離_レジェンドOB.zip; N=121; fi
[ -f out/dot-npb.$PH.html ] && [ -f $HD/engine.js ] || { echo "版が無い"; exit 1; }
[ -f out/manifest.$PH.json ] || cp root91/var/$PH/out/manifest.O53.json out/manifest.$PH.json
[ -e out/off/$N ] && { echo "out/off/$N がもうある（消さない。中を見てから決める）"; exit 1; }
PH=$PH HD=$HD TESTS="lib.js same_hl.js state_hash.js s3_lib.js heavy.sh inputs_protect.js inputs_scan.js safe_rm.sh mode_restore.js" bash tools/pack_off_hl.sh $N $Z > $C/pack${N}_1.log 2>&1 || true
D=out/off/$N
[ -f $D/dot-npb.html ] || { echo "pack failed"; tail -5 $C/pack${N}_1.log; exit 1; }
[ -f $HD/ai-physics.js ] && cp $HD/ai-physics.js $D/headless/
P=$D/書類; mkdir -p $P
cp $C/新要素報告_納品121.md $C/pack121.sh $P/
for d in 敬遠の記録 大正義打線 本塁打の飛距離; do (cd "$REPO" && find "$d" -type f \( -name '*.md' -o -name '*.txt' -o -name '*.js' -o -name '*.py' -o -name '*.sh' -o -name '*.json' -o -name '*.log' \) -size -2M -print0 | xargs -0 -I{} cp --parents {} $S/$P/); done
cp $C/はじめに読んでください.txt $D/
(cd $D && sha256sum dot-npb.html headless/*.js headless/*.mjs > SHA256SUMS.txt)
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
mv out/off/$Z $REPO/$Z
ls -la $REPO/$Z; head -3 $D/SHA256SUMS.txt
echo PACK${N}_DONE
