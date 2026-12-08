#!/bin/bash
# CI4 本体B-1-2 の組み立て（計画 deliveries/CI4/本体B/CI4_BODY_B12_PLAN.md §2・§6）。もとの版：ゲームは第3段.2 の O57zg2（work/s32/mods_O57zg2）、
# ヘッドレスの engine.js 以外は 2.2b-5 の headless159（本体A-5 の headless-live.js・2.2b-5 の README）。書いた時刻はファイルの保存の時刻を見ること。
# bash build_b12.sh <NAME> <HEADLESSDIR> <K の JSON か -> <model の名前>
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; NAME=$1; HD=$2; KJ=$3; MODEL=$4; W=work/ci4b12; M=$W/mods_$NAME; O=out/ci4b12/build_$NAME; mkdir -p $O
BASE=work/s32/mods_O57zg2; TPLD=${TPLD:-headless159}
# 本体B-1-2 の計画 §8.5：2.2b-5 の審査が fix で、その直しの版 2.2b-6（headless161。README だけ）ができたので、O57zg3・headless160 は TPLD=headless161 で組み立てる（B12K1 は headless159 で組み立てた。engine.js は 159 と 161 で同じ）
echo "==> build $NAME $(date +%T)"
[ -e $HD ] && { echo "STOP $HD がもうある"; exit 1; }
[ -e out/dot-npb.$NAME.html ] && { echo "STOP out/dot-npb.$NAME.html がもうある"; exit 1; }
[ -e $M ] && { echo "STOP $M がもうある"; exit 1; }
cp -r $BASE $M || exit 1
python3 -I $W/patch_b12.py $M/tm_O53_99_zzci4b.js $KJ $MODEL || exit 1
node --check $M/tm_O53_99_zzci4b.js || exit 1; echo "SYNTAX OK"
diff -rq $BASE $M
TPL=$TPLD bash work/ci4/rbc.sh $NAME $M $HD; rc=$?; echo "EXIT rbc $rc"; [ $rc -eq 0 ] || exit 1
for f in $(cd $TPLD && find . -type f ! -name engine.js ! -name .ok | sort); do cmp -s $TPLD/$f $HD/$f || echo "DIFF_FILE $f"; done
diff out/dot-npb.O57zg2.html out/dot-npb.$NAME.html > $O/diff_O57zg2_$NAME.diff; echo "html diff lines $(grep -c '^[<>]' $O/diff_O57zg2_$NAME.diff) removed $(grep -c '^<' $O/diff_O57zg2_$NAME.diff)"
diff $TPLD/engine.js $HD/engine.js > $O/engine_diff_${TPLD#headless}_$NAME.diff; echo "engine diff lines ($TPLD) $(grep -c '^[<>]' $O/engine_diff_${TPLD#headless}_$NAME.diff) removed $(grep -c '^<' $O/engine_diff_${TPLD#headless}_$NAME.diff)"
grep -o '"output_sha256": "[a-f0-9]*"' root90/var/$NAME/out/manifest.O53.json
echo "refused/WARNING $(grep -c 'refused\|WARNING' work/ci4/build_$NAME.log)"
cp work/ci4/build_$NAME.log work/ci4/hlbuild_$NAME.log $O/ 2>/dev/null
echo "BUILD_B12_DONE $NAME $(date +%T)"
