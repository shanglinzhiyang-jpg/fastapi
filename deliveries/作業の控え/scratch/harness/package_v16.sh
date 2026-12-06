#!/bin/bash
# package_v16.sh <PHASE> <n> <label> : out/v16/<n>_<label>/ with dot-npb.html, TM_PROGRESS.md, TM_TESTS.tsv, SHA256SUMS → zip
set -e
SP=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
PH=$1; N=$2; LB=$3; UPTO=$4; D=$SP/out/v16/$N
rm -rf $D; mkdir -p $D
cp $SP/out/dot-npb.$PH.html $D/dot-npb.html
cp $SP/out/v16/TM_PROGRESS.md $D/
python3 -I $SP/harness/v16_tests.py $SP/out $D $UPTO
for f in "${@:5}"; do cp "$f" $D/; done
cd $D
{ sha256sum dot-npb.html; echo "355ea4c477c958f2d3ef2c909a5483d78dee92079157abce9e19ef05fffb3e03  （土台：FRANCHISE DNA 1.0 導入版）"; echo "fc2352919363528ecb49ad0fab1912704c571df0fce7b50b4553b6ed480ebbf6  （元の dot-npb.html）"; } > SHA256SUMS.txt
rm -f "../DOT-NPB_v1.6-${N}_${LB}.zip"; zip -q -9 "../DOT-NPB_v1.6-${N}_${LB}.zip" *
ls -la ..
