#!/bin/bash
# CI4 本体B-1-3 の組み立て（計画 deliveries/CI4/本体B/CI4_BODY_B13_PLAN.md §2・§7）。もとの版：ゲームは本体B-1-2 の O57zg3（work/ci4b12/mods_O57zg3）、
# ヘッドレスの engine.js 以外は第2段.2b-7 の headless163（README は fix_readme_b13.py で「CI4 本体 第A段」の節だけ直す）。書いた時刻はファイルの保存の時刻を見ること。
# bash build_b13.sh <NAME> <HEADLESSDIR> [model の名前（既定 ci4s-v3）]
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; NAME=$1; HD=$2; MODEL=${3:-ci4s-v3}; W=work/ci4b13; M=$W/mods_$NAME; O=out/ci4b13/build_$NAME; mkdir -p $O
T=/home/user/fastapi/deliveries/CI4/本体B/道具/b13; BASE=work/ci4b12/mods_O57zg3; TPLD=${TPLD:-headless163}
echo "==> build $NAME $(date +%T) TPLD=$TPLD"
[ -e $HD ] && { echo "STOP $HD がもうある"; exit 1; }
[ -e out/dot-npb.$NAME.html ] && { echo "STOP out/dot-npb.$NAME.html がもうある"; exit 1; }
[ -e $M ] && { echo "STOP $M がもうある"; exit 1; }
cp -r $BASE $M || exit 1
python3 -I $T/patch_b13.py $M/tm_O53_99_zzci4b.js $MODEL || exit 1
node --check $M/tm_O53_99_zzci4b.js || exit 1; echo "SYNTAX OK"
diff -rq $BASE $M
TPL=$TPLD bash work/ci4/rbc.sh $NAME $M $HD; rc=$?; echo "EXIT rbc $rc"; [ $rc -eq 0 ] || exit 1
python3 -I $T/fix_readme_b13.py $HD/README.md || exit 1
for f in $(cd $TPLD && find . -type f ! -name engine.js ! -name README.md ! -name .ok | sort); do cmp -s $TPLD/$f $HD/$f || echo "DIFF_FILE $f"; done
diff out/dot-npb.O57zg3.html out/dot-npb.$NAME.html > $O/diff_O57zg3_$NAME.diff; echo "html diff lines $(grep -c '^[<>]' $O/diff_O57zg3_$NAME.diff) removed $(grep -c '^<' $O/diff_O57zg3_$NAME.diff)"
diff $TPLD/engine.js $HD/engine.js > $O/engine_diff_${TPLD#headless}_$NAME.diff; echo "engine diff lines ($TPLD) $(grep -c '^[<>]' $O/engine_diff_${TPLD#headless}_$NAME.diff) removed $(grep -c '^<' $O/engine_diff_${TPLD#headless}_$NAME.diff)"
diff $TPLD/README.md $HD/README.md > $O/readme_diff_${TPLD#headless}_$NAME.diff; echo "readme diff lines ($TPLD) $(grep -c '^[<>]' $O/readme_diff_${TPLD#headless}_$NAME.diff)"
grep -o '"output_sha256": "[a-f0-9]*"' root90/var/$NAME/out/manifest.O53.json
echo "refused/WARNING $(grep -c 'refused\|WARNING' work/ci4/build_$NAME.log)"
cp work/ci4/build_$NAME.log work/ci4/hlbuild_$NAME.log $O/ 2>/dev/null
echo "BUILD_B13_DONE $NAME $(date +%T)"
