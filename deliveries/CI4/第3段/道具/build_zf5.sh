#!/bin/bash
# CI4 第3段.1：O57zf5（mods_s31＝2.2c-2 の mods_c2 の tm_O53_99_zplog.js を fix_s31.py で直した物）と headless152y（雛形 headless152x）を組み立てる。書いた時刻はファイルの保存の時刻を見ること
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; mkdir -p out/s31b
echo "==> build $(date +%T)"
TPL=headless152x bash work/ci4/rbc.sh O57zf5 work/s31b/mods_s31 headless152y; rc=$?; echo "EXIT rbc $rc"; [ $rc -eq 0 ] || exit 1
for f in $(cd headless152x && find . -type f ! -name engine.js ! -name .ok | sort); do cmp -s headless152x/$f headless152y/$f || echo "DIFF_ANY $f"; done
diff out/dot-npb.O57zf4.html out/dot-npb.O57zf5.html > out/s31b/diff_O57zf4_O57zf5.diff; echo "html diff lines $(grep -c '^[<>]' out/s31b/diff_O57zf4_O57zf5.diff)"
diff work/ci4c2/mods_c2/tm_O53_99_zplog.js work/s31b/mods_s31/tm_O53_99_zplog.js > out/s31b/mod_diff_c2_s31.diff; echo "module diff lines $(grep -c '^[<>]' out/s31b/mod_diff_c2_s31.diff)"
diff headless152x/engine.js headless152y/engine.js > out/s31b/engine_diff_152x_152y.diff; echo "engine diff lines $(grep -c '^[<>]' out/s31b/engine_diff_152x_152y.diff)"
grep -o '"output_sha256": "[a-f0-9]*"' root90/var/O57zf5/out/manifest.O53.json
echo "refused/WARNING $(grep -c 'refused\|WARNING' work/ci4/build_O57zf5.log)"
cp work/ci4/build_O57zf5.log work/ci4/hlbuild_O57zf5.log out/s31b/ 2>/dev/null
echo "BUILD_ZF5_DONE $(date +%T)"
