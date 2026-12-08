#!/bin/bash
# CI4 第2段.2b-3：O57ze5（mods_e5）と headless152r（雛形 headless152q＝2.2b-2）を組み立て、ヘッドレスの説明と誤りを直す（patch_hl4.js）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
echo "==> build $(date +%T)"
TPL=headless152q bash work/ci4/rbc.sh O57ze5 work/ci4e/mods_e5 headless152r; rc=$?; echo "EXIT rbc $rc"; [ $rc -eq 0 ] || exit 1
node work/ci4e/patch_hl4.js headless152r; rc=$?; echo "EXIT patch_hl4 $rc"; [ $rc -eq 0 ] || exit 1
diff headless152q/headless-api.js headless152r/headless-api.js > out/ci4e5/hlapi_152q_152r.diff; echo "hlapi diff lines $(grep -c '^[<>]' out/ci4e5/hlapi_152q_152r.diff) removed $(grep -c '^<' out/ci4e5/hlapi_152q_152r.diff)"
diff headless152q/README.md headless152r/README.md > out/ci4e5/readme_152q_152r.diff; echo "readme diff lines $(grep -c '^[<>]' out/ci4e5/readme_152q_152r.diff)"
diff out/dot-npb.O57ze4.html out/dot-npb.O57ze5.html > out/ci4e5/diff_O57ze4_O57ze5.diff; echo "html diff lines $(grep -c '^[<>]' out/ci4e5/diff_O57ze4_O57ze5.diff)"
grep -o '"output_sha256": "[a-f0-9]*"' root90/var/O57ze5/out/manifest.O53.json
echo "BUILD_ZE5_DONE $(date +%T)"
