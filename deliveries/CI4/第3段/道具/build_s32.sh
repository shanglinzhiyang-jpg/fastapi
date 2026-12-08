#!/bin/bash
# CI4 第3段.2 の組み立て（計画 deliveries/CI4/第3段/CI4_S3_2_PLAN.md §1・S32-T1）。もとの版は本体B-1 の O57zg1（mods_O57zg1・雛形 headless156）。書いた時刻はファイルの保存の時刻を見ること。
# bash build_s32.sh   （mods_O57zg2 は mods_O57zg1 の写しに fix_s32.py を当てた物。無ければ作る）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; NAME=O57zg2; HD=headless157; W=work/s32; M=$W/mods_$NAME; B=work/ci4b1/mods_O57zg1; O=out/s32/build; mkdir -p $O
D3=/home/user/fastapi/deliveries/CI4/第3段/道具
echo "==> build $NAME $(date +%T)"
[ -e $HD ] && { echo "STOP $HD がもうある"; exit 1; }
[ -e out/dot-npb.$NAME.html ] && { echo "STOP out/dot-npb.$NAME.html がもうある"; exit 1; }
if [ ! -e $M ]; then cp -r $B $M || exit 1; python3 -I $D3/fix_s32.py $M/tm_O53_99_zplog.js || exit 1; fi
node --check $M/tm_O53_99_zplog.js || exit 1; echo "SYNTAX OK"
diff -rq $B $M
TPL=headless156 bash work/ci4/rbc.sh $NAME $M $HD; rc=$?; echo "EXIT rbc $rc"; [ $rc -eq 0 ] || exit 1
for f in $(cd headless156 && find . -type f ! -name engine.js ! -name .ok | sort); do cmp -s headless156/$f $HD/$f || echo "DIFF_FILE $f"; done
diff out/dot-npb.O57zg1.html out/dot-npb.$NAME.html > $O/diff_O57zg1_$NAME.diff; echo "html diff lines $(grep -c '^[<>]' $O/diff_O57zg1_$NAME.diff) removed $(grep -c '^<' $O/diff_O57zg1_$NAME.diff)"
diff headless156/engine.js $HD/engine.js > $O/engine_diff_156_$NAME.diff; echo "engine diff lines $(grep -c '^[<>]' $O/engine_diff_156_$NAME.diff) removed $(grep -c '^<' $O/engine_diff_156_$NAME.diff)"
grep -o '"output_sha256": "[a-f0-9]*"' root90/var/$NAME/out/manifest.O53.json
echo "refused/WARNING $(grep -c 'refused\|WARNING' work/ci4/build_$NAME.log)"
python3 -I work/ci4b1/b1t1_rng.py $B $M > $O/rng_O57zg1_$NAME.txt; tail -n 2 $O/rng_O57zg1_$NAME.txt
cp work/ci4/build_$NAME.log work/ci4/hlbuild_$NAME.log $O/ 2>/dev/null
echo "BUILD_S32_DONE $NAME $(date +%T)"
