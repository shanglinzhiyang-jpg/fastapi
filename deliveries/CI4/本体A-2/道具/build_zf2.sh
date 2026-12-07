#!/bin/bash
# CI4 本体A-2：O57zf2（mods_a2＝mods_h1 の tm_O53_99_zzci4b.js を fix_a2.py で直した物）と headless152v（雛形 headless152u）を組み立て、ヘッドレスの写し・もどしと README を直す（patch_hl7.js）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; mkdir -p out/ci4a2
echo "==> build $(date +%T)"
TPL=headless152u bash work/ci4/rbc.sh O57zf2 work/ci4a2/mods_a2 headless152v; rc=$?; echo "EXIT rbc $rc"; [ $rc -eq 0 ] || exit 1
node work/ci4a2/patch_hl7.js headless152v; rc=$?; echo "EXIT patch_hl7 $rc"; [ $rc -eq 0 ] || exit 1
diff headless152u/headless-api.js headless152v/headless-api.js > out/ci4a2/hlapi_152u_152v.diff; echo "hlapi diff lines $(grep -c '^[<>]' out/ci4a2/hlapi_152u_152v.diff)"
diff headless152u/README.md headless152v/README.md > out/ci4a2/readme_152u_152v.diff; echo "readme diff lines $(grep -c '^[<>]' out/ci4a2/readme_152u_152v.diff)"
for f in $(cd headless152u && ls *.js *.mjs); do [ "$f" = engine.js ] && continue; cmp -s headless152u/$f headless152v/$f || echo "DIFF_FILE $f"; done
diff out/dot-npb.O57zf1.html out/dot-npb.O57zf2.html > out/ci4a2/diff_O57zf1_O57zf2.diff; echo "html diff lines $(grep -c '^[<>]' out/ci4a2/diff_O57zf1_O57zf2.diff)"
grep -o '"output_sha256": "[a-f0-9]*"' root90/var/O57zf2/out/manifest.O53.json
grep -c "refused\|WARNING" work/ci4/build_O57zf2.log
echo "BUILD_ZF2_DONE $(date +%T)"
