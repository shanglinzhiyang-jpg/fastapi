#!/bin/bash
# CI4 合わせ版 O57zg7 の組み立て（計画 deliveries/CI4/合わせ版_O57zg7/計画.md §1・M7-T1）。合わせ版_O57zg6/道具/build_m6.sh の写しで、もとを mods_O57zg5（本体B-1-3）・雛形を headless164 にした。
# 書いた時刻はファイルの保存の時刻を見ること。使い方：bash build_m6.sh
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; NAME=O57zg7; HD=headless166; W=work/m7; M=$W/mods_$NAME; B=work/ci4b13/mods_O57zg5; O=out/m7/build; mkdir -p $O $W
D3=/home/user/fastapi/deliveries/CI4/第3段/道具
echo "==> build $NAME $(date +%T)"
[ -e $HD ] && { echo "STOP $HD がもうある"; exit 1; }
[ -e out/dot-npb.$NAME.html ] && { echo "STOP out/dot-npb.$NAME.html がもうある"; exit 1; }
if [ ! -e $M ]; then cp -r $B $M || exit 1; python3 -I $D3/fix_s34.py $M/tm_O53_99_zplog.js || exit 1; fi
node --check $M/tm_O53_99_zplog.js || exit 1; echo "SYNTAX OK"
echo "-- diff mods_O57zg5"; diff -rq $B $M; echo "-- diff mods_O57zg6"; diff -rq work/m6/mods_O57zg6 $M
TPL=headless164 bash work/ci4/rbc.sh $NAME $M $HD; rc=$?; echo "EXIT rbc $rc"; [ $rc -eq 0 ] || exit 1
for f in $(cd headless164 && find . -type f ! -name engine.js ! -name .ok | sort); do cmp -s headless164/$f $HD/$f || echo "DIFF_FILE $f"; done
for f in $(cd $HD && find . -type f ! -name engine.js ! -name .ok | sort); do [ -e headless164/$f ] || echo "EXTRA_FILE $f"; done
grep -o '"output_sha256": "[a-f0-9]*"' root90/var/$NAME/out/manifest.O53.json
echo "refused/WARNING $(grep -c 'refused\|WARNING' work/ci4/build_$NAME.log)"
python3 -I work/ci4b1/b1t1_rng.py $B $M > $O/rng_O57zg5_$NAME.txt; tail -n 2 $O/rng_O57zg5_$NAME.txt
cp work/ci4/build_$NAME.log work/ci4/hlbuild_$NAME.log $O/ 2>/dev/null
echo "BUILD_M7_DONE $NAME $(date +%T)"
