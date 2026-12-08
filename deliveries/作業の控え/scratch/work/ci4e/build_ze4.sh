#!/bin/bash
# CI4 第2段.2b-2：O57ze4（mods_e4）と headless152q（雛形 headless152p＝2.2b）を組み立て、ヘッドレスの説明と誤りを直す（patch_hl3.js）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
echo "==> build $(date +%T)"
TPL=headless152p bash work/ci4/rbc.sh O57ze4 work/ci4e/mods_e4 headless152q; rc=$?; echo "EXIT rbc $rc"; [ $rc -eq 0 ] || exit 1
node work/ci4e/patch_hl3.js headless152q; rc=$?; echo "EXIT patch_hl3 $rc"; [ $rc -eq 0 ] || exit 1
diff headless152p/headless-api.js headless152q/headless-api.js > out/ci4e4/hlapi_152p_152q.diff; echo "hlapi diff lines $(grep -c '^[<>]' out/ci4e4/hlapi_152p_152q.diff) removed $(grep -c '^<' out/ci4e4/hlapi_152p_152q.diff)"
diff headless152p/README.md headless152q/README.md > out/ci4e4/readme_152p_152q.diff; echo "readme diff lines $(grep -c '^[<>]' out/ci4e4/readme_152p_152q.diff)"
diff out/dot-npb.O57ze3.html out/dot-npb.O57ze4.html > out/ci4e4/diff_O57ze3_O57ze4.diff; echo "html diff lines $(grep -c '^[<>]' out/ci4e4/diff_O57ze3_O57ze4.diff)"
grep -o '"output_sha256": "[a-f0-9]*"' root90/var/O57ze4/out/manifest.O53.json
echo "BUILD_ZE4_DONE $(date +%T)"
