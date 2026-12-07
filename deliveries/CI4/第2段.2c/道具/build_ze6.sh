#!/bin/bash
# CI4 第2段.2c-1：O57ze6（mods_f1）と headless152s（雛形 headless152r＝2.2b-3）を組み立てる。画面だけの直しなのでヘッドレスの命令は変えない（headless-api.js・README は 152r と同じはず）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
echo "==> build $(date +%T)"
TPL=headless152r bash work/ci4/rbc.sh O57ze6 work/ci4f/mods_f1 headless152s; rc=$?; echo "EXIT rbc $rc"; [ $rc -eq 0 ] || exit 1
cmp headless152r/headless-api.js headless152s/headless-api.js && echo "hlapi same"; cmp headless152r/README.md headless152s/README.md && echo "readme same"
diff out/dot-npb.O57ze5.html out/dot-npb.O57ze6.html > out/ci4f1/diff_O57ze5_O57ze6.diff; echo "html diff lines $(grep -c '^[<>]' out/ci4f1/diff_O57ze5_O57ze6.diff)"
grep -o '"output_sha256": "[a-f0-9]*"' root90/var/O57ze6/out/manifest.O53.json
echo "BUILD_ZE6_DONE $(date +%T)"
