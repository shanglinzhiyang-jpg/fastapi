#!/bin/bash
# CI4 本体 第A段：O57zf1（mods_h1＝mods_g1＋tm_O53_99_zzci4b.js）と headless152u（雛形 headless152t）を組み立て、ヘッドレスの命令を足す（patch_hl6.js）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; mkdir -p out/ci4h1
echo "==> build $(date +%T)"
TPL=headless152t bash work/ci4/rbc.sh O57zf1 work/ci4h/mods_h1 headless152u; rc=$?; echo "EXIT rbc $rc"; [ $rc -eq 0 ] || exit 1
node work/ci4h/patch_hl6.js headless152u; rc=$?; echo "EXIT patch_hl6 $rc"; [ $rc -eq 0 ] || exit 1
diff headless152t/headless-api.js headless152u/headless-api.js > out/ci4h1/hlapi_152t_152u.diff; echo "hlapi diff lines $(grep -c '^[<>]' out/ci4h1/hlapi_152t_152u.diff)"
diff headless152t/README.md headless152u/README.md > out/ci4h1/readme_152t_152u.diff; echo "readme diff lines $(grep -c '^[<>]' out/ci4h1/readme_152t_152u.diff)"
diff out/dot-npb.O57ze7.html out/dot-npb.O57zf1.html > out/ci4h1/diff_O57ze7_O57zf1.diff; echo "html diff lines $(grep -c '^[<>]' out/ci4h1/diff_O57ze7_O57zf1.diff)"
grep -o '"output_sha256": "[a-f0-9]*"' root90/var/O57zf1/out/manifest.O53.json
grep -c "refused\|WARNING" work/ci4/build_O57zf1.log
echo "BUILD_ZF1_DONE $(date +%T)"
