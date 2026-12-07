#!/bin/bash
# 修正28-2：O57zf7（mods_f282＝本体A-4 の mods_a4 に tm_O53_99_zzinjwrap.js を足した物）と headless153（雛形 headless152z）を組み立てる。書いた時刻はファイルの保存の時刻を見ること
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; O=out/f282; mkdir -p $O
echo "==> build $(date +%T)"
[ -e headless153 ] && { echo "STOP headless153 がもうある"; exit 1; }
diff -rq work/ci4a4b/mods_a4 work/f282/mods_f282
node --check work/f282/mods_f282/tm_O53_99_zzinjwrap.js && echo "SYNTAX OK" || exit 1
TPL=headless152z bash work/ci4/rbc.sh O57zf7 work/f282/mods_f282 headless153; rc=$?; echo "EXIT rbc $rc"; [ $rc -eq 0 ] || exit 1
for f in $(cd headless152z && find . -type f ! -name engine.js ! -name .ok | sort); do cmp -s headless152z/$f headless153/$f || echo "DIFF_FILE $f"; done
diff out/dot-npb.O57zf6.html out/dot-npb.O57zf7.html > $O/diff_O57zf6_O57zf7.diff; echo "html diff lines $(grep -c '^[<>]' $O/diff_O57zf6_O57zf7.diff)"
diff headless152z/engine.js headless153/engine.js > $O/engine_diff_152z_153.diff; echo "engine diff lines $(grep -c '^[<>]' $O/engine_diff_152z_153.diff)"
grep -o '"output_sha256": "[a-f0-9]*"' root90/var/O57zf7/out/manifest.O53.json
echo "refused/WARNING $(grep -c 'refused\|WARNING' work/ci4/build_O57zf7.log)"
cp work/ci4/build_O57zf7.log work/ci4/hlbuild_O57zf7.log $O/ 2>/dev/null
echo "BUILD_ZF7_DONE $(date +%T)"
