#!/bin/bash
# CI4 本体B-1 の組み立て（計画 deliveries/CI4/本体B/CI4_BODY_B_PLAN.md §7.7〜7.9）。もとの版は修正51-2 の O57zf9（mods_f512・雛形 headless155）。書いた時刻はファイルの保存の時刻を見ること。
# bash build_b1.sh <NAME> <HEADLESSDIR> <K の JSON か -> <model の名前>
#  ・mods_f512 を写し、zzci4b に patch_b1.py（係数の入れ物・react.act/agr・cAct）と patch_b1g.py（game(gk,lim)）を当て、画面のモジュール tm_O53_99_zzci4v.js を足す。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; NAME=$1; HD=$2; KJ=$3; MODEL=$4; W=work/ci4b1; M=$W/mods_$NAME; O=out/ci4b1/build_$NAME; mkdir -p $O
echo "==> build $NAME $(date +%T)"
[ -e $HD ] && { echo "STOP $HD がもうある"; exit 1; }
[ -e out/dot-npb.$NAME.html ] && { echo "STOP out/dot-npb.$NAME.html がもうある"; exit 1; }
[ -e $M ] && { echo "STOP $M がもうある"; exit 1; }
cp -r work/f512/mods_f512 $M || exit 1
python3 -I $W/patch_b1.py $M/tm_O53_99_zzci4b.js $KJ $MODEL || exit 1
python3 -I $W/patch_b1g.py $M/tm_O53_99_zzci4b.js || exit 1
cp $W/tm_O53_99_zzci4v.js $M/ || exit 1
for f in tm_O53_99_zzci4b.js tm_O53_99_zzci4v.js; do node --check $M/$f || exit 1; done; echo "SYNTAX OK"
diff -rq work/f512/mods_f512 $M
TPL=headless155 bash work/ci4/rbc.sh $NAME $M $HD; rc=$?; echo "EXIT rbc $rc"; [ $rc -eq 0 ] || exit 1
for f in $(cd headless155 && find . -type f ! -name engine.js ! -name .ok | sort); do cmp -s headless155/$f $HD/$f || echo "DIFF_FILE $f"; done
diff out/dot-npb.O57zf9.html out/dot-npb.$NAME.html > $O/diff_O57zf9_$NAME.diff; echo "html diff lines $(grep -c '^[<>]' $O/diff_O57zf9_$NAME.diff) removed $(grep -c '^<' $O/diff_O57zf9_$NAME.diff)"
diff headless155/engine.js $HD/engine.js > $O/engine_diff_155_$NAME.diff; echo "engine diff lines $(grep -c '^[<>]' $O/engine_diff_155_$NAME.diff) removed $(grep -c '^<' $O/engine_diff_155_$NAME.diff)"
grep -o '"output_sha256": "[a-f0-9]*"' root90/var/$NAME/out/manifest.O53.json
echo "refused/WARNING $(grep -c 'refused\|WARNING' work/ci4/build_$NAME.log)"
cp work/ci4/build_$NAME.log work/ci4/hlbuild_$NAME.log $O/ 2>/dev/null
echo "BUILD_B1_DONE $NAME $(date +%T)"
