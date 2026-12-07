#!/bin/bash
# 修正51-2：O57zf9（mods_f512＝2.2c-3 の mods_c3 に tm_O53_99_zploglive.js を足した物）と headless155（雛形 headless154）を組み立てる。書いた時刻はファイルの保存の時刻を見ること
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; O=out/f512; mkdir -p $O
echo "==> build $(date +%T)"
[ -e headless155 ] && { echo "STOP headless155 がもうある"; exit 1; }
diff -rq work/ci4c3/mods_c3 work/f512/mods_f512
node --check work/f512/mods_f512/tm_O53_99_zploglive.js && echo "SYNTAX OK" || exit 1
TPL=headless154 bash work/ci4/rbc.sh O57zf9 work/f512/mods_f512 headless155; rc=$?; echo "EXIT rbc $rc"; [ $rc -eq 0 ] || exit 1
for f in $(cd headless154 && find . -type f ! -name engine.js ! -name .ok | sort); do cmp -s headless154/$f headless155/$f || echo "DIFF_FILE $f"; done
diff out/dot-npb.O57zf8.html out/dot-npb.O57zf9.html > $O/diff_O57zf8_O57zf9.diff; echo "html diff lines $(grep -c '^[<>]' $O/diff_O57zf8_O57zf9.diff) removed $(grep -c '^<' $O/diff_O57zf8_O57zf9.diff)"
diff headless154/engine.js headless155/engine.js > $O/engine_diff_154_155.diff; echo "engine diff lines $(grep -c '^[<>]' $O/engine_diff_154_155.diff) removed $(grep -c '^<' $O/engine_diff_154_155.diff)"
grep -o '"output_sha256": "[a-f0-9]*"' root90/var/O57zf9/out/manifest.O53.json
echo "refused/WARNING $(grep -c 'refused\|WARNING' work/ci4/build_O57zf9.log)"
cp work/ci4/build_O57zf9.log work/ci4/hlbuild_O57zf9.log $O/ 2>/dev/null
echo "BUILD_ZF9_DONE $(date +%T)"
