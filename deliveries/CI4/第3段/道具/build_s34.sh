#!/bin/bash
# CI4 第3段.4 の組み立て（計画 deliveries/CI4/第3段/CI4_S3_4_PLAN.md §1・S34-T1）。build_s32.sh の写しで、もとの版を第3段.2 の O57zg2（mods_O57zg2・雛形 headless157）にした。書いた時刻はファイルの保存の時刻を見ること。
# bash build_s34.sh   （mods_O57zg4 は mods_O57zg2 の写しに fix_s34.py を当てた物。無ければ作る）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; NAME=O57zg4; HD=headless162; W=work/s34; M=$W/mods_$NAME; B=work/s32/mods_O57zg2; O=out/s34/build; mkdir -p $O
D3=/home/user/fastapi/deliveries/CI4/第3段/道具
echo "==> build $NAME $(date +%T)"
[ -e $HD ] && { echo "STOP $HD がもうある"; exit 1; }
[ -e out/dot-npb.$NAME.html ] && { echo "STOP out/dot-npb.$NAME.html がもうある"; exit 1; }
if [ ! -e $M ]; then cp -r $B $M || exit 1; python3 -I $D3/fix_s34.py $M/tm_O53_99_zplog.js || exit 1; fi
node --check $M/tm_O53_99_zplog.js || exit 1; echo "SYNTAX OK"
diff -rq $B $M
TPL=headless157 bash work/ci4/rbc.sh $NAME $M $HD; rc=$?; echo "EXIT rbc $rc"; [ $rc -eq 0 ] || exit 1
for f in $(cd headless157 && find . -type f ! -name engine.js ! -name .ok | sort); do cmp -s headless157/$f $HD/$f || echo "DIFF_FILE $f"; done
diff out/dot-npb.O57zg2.html out/dot-npb.$NAME.html > $O/diff_O57zg2_$NAME.diff; echo "html diff lines $(grep -c '^[<>]' $O/diff_O57zg2_$NAME.diff) removed $(grep -c '^<' $O/diff_O57zg2_$NAME.diff)"
diff headless157/engine.js $HD/engine.js > $O/engine_diff_157_$NAME.diff; echo "engine diff lines $(grep -c '^[<>]' $O/engine_diff_157_$NAME.diff) removed $(grep -c '^<' $O/engine_diff_157_$NAME.diff)"
grep -o '"output_sha256": "[a-f0-9]*"' root90/var/$NAME/out/manifest.O53.json
echo "refused/WARNING $(grep -c 'refused\|WARNING' work/ci4/build_$NAME.log)"
python3 -I work/ci4b1/b1t1_rng.py $B $M > $O/rng_O57zg2_$NAME.txt; tail -n 2 $O/rng_O57zg2_$NAME.txt
cp work/ci4/build_$NAME.log work/ci4/hlbuild_$NAME.log $O/ 2>/dev/null
echo "BUILD_S34_DONE $NAME $(date +%T)"
