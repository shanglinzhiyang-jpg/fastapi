#!/bin/bash
# CI4 第2段.2c-3：O57zf8（mods_c3＝修正28-2 の mods_f282 の tm_O53_99_zzci4a.js に N1・N2 を当てた物）と headless154（雛形 headless153）を組み立てる。書いた時刻はファイルの保存の時刻を見ること
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; O=out/ci4c3; mkdir -p $O
echo "==> build $(date +%T)"
[ -e headless154 ] && { echo "STOP headless154 がもうある"; exit 1; }
diff -rq work/f282/mods_f282 work/ci4c3/mods_c3
node --check work/ci4c3/mods_c3/tm_O53_99_zzci4a.js && echo "SYNTAX OK" || exit 1
TPL=headless153 bash work/ci4/rbc.sh O57zf8 work/ci4c3/mods_c3 headless154; rc=$?; echo "EXIT rbc $rc"; [ $rc -eq 0 ] || exit 1
for f in $(cd headless153 && find . -type f ! -name engine.js ! -name .ok | sort); do cmp -s headless153/$f headless154/$f || echo "DIFF_FILE $f"; done
diff out/dot-npb.O57zf7.html out/dot-npb.O57zf8.html > $O/diff_O57zf7_O57zf8.diff; echo "html diff lines $(grep -c '^[<>]' $O/diff_O57zf7_O57zf8.diff)"
diff headless153/engine.js headless154/engine.js > $O/engine_diff_153_154.diff; echo "engine diff lines $(grep -c '^[<>]' $O/engine_diff_153_154.diff)"
grep -o '"output_sha256": "[a-f0-9]*"' root90/var/O57zf8/out/manifest.O53.json
echo "refused/WARNING $(grep -c 'refused\|WARNING' work/ci4/build_O57zf8.log)"
cp work/ci4/build_O57zf8.log work/ci4/hlbuild_O57zf8.log $O/ 2>/dev/null
echo "BUILD_ZF8_DONE $(date +%T)"
