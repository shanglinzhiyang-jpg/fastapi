#!/bin/bash
# CI4 第2段.2b：O57ze3（mods_e3）と headless152p（雛形 headless152o＝2.2a）を組み立て、ヘッドレスに命令2つを足す（patch_hl2.js）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
echo "==> build $(date +%T)"
TPL=headless152o bash work/ci4/rbc.sh O57ze3 work/ci4e/mods_e3 headless152p; rc=$?; echo "EXIT rbc $rc"; [ $rc -eq 0 ] || exit 1
node work/ci4e/patch_hl2.js headless152p; echo "EXIT patch_hl2 $?"
diff headless152o/headless-api.js headless152p/headless-api.js > work/ci4e/hlapi_152o_152p.diff; echo "hlapi diff lines $(grep -c '^[<>]' work/ci4e/hlapi_152o_152p.diff) removed $(grep -c '^<' work/ci4e/hlapi_152o_152p.diff)"
diff out/dot-npb.O57ze2.html out/dot-npb.O57ze3.html > out/ci4e3/diff_O57ze2_O57ze3.diff; echo "html diff lines $(grep -c '^[<>]' out/ci4e3/diff_O57ze2_O57ze3.diff)"   # 直し：はじめは out/ci4e2（2.2a の結果）に書いていたので、out/ci4e3 に移した
grep -o '"output_sha256": "[a-f0-9]*"' root90/var/O57ze3/out/manifest.O53.json
echo "BUILD_ZE3_DONE $(date +%T)"
