#!/bin/bash
# CI4 第2段.2b-4：O57ze7（mods_g1）と headless152t（雛形 headless152s＝2.2c-1）を組み立て、README を直す（patch_hl5.js）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
echo "==> build $(date +%T)"
TPL=headless152s bash work/ci4/rbc.sh O57ze7 work/ci4g/mods_g1 headless152t; rc=$?; echo "EXIT rbc $rc"; [ $rc -eq 0 ] || exit 1
node work/ci4g/patch_hl5.js headless152t; rc=$?; echo "EXIT patch_hl5 $rc"; [ $rc -eq 0 ] || exit 1
cmp headless152s/headless-api.js headless152t/headless-api.js && echo "hlapi same"
diff headless152s/README.md headless152t/README.md > out/ci4g1/readme_152s_152t.diff; echo "readme diff lines $(grep -c '^[<>]' out/ci4g1/readme_152s_152t.diff)"
diff out/dot-npb.O57ze6.html out/dot-npb.O57ze7.html > out/ci4g1/diff_O57ze6_O57ze7.diff; echo "html diff lines $(grep -c '^[<>]' out/ci4g1/diff_O57ze6_O57ze7.diff)"
grep -o '"output_sha256": "[a-f0-9]*"' root90/var/O57ze7/out/manifest.O53.json
echo "BUILD_ZE7_DONE $(date +%T)"
