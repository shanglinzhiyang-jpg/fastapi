#!/bin/bash
# CI4 第2段.2c-2：O57zf4（mods_c2＝本体A-3 の mods_a3 の tm_O53_99_zzci4a.js を fix22c2.py で直した物）と headless152x（雛形 headless152w）を組み立てる。書いた時刻はファイルの保存の時刻を見ること
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; mkdir -p out/ci4c2
echo "==> build $(date +%T)"
TPL=headless152w bash work/ci4/rbc.sh O57zf4 work/ci4c2/mods_c2 headless152x; rc=$?; echo "EXIT rbc $rc"; [ $rc -eq 0 ] || exit 1
for f in $(cd headless152w && ls *.js *.mjs *.md 2>/dev/null); do [ "$f" = engine.js ] && continue; cmp -s headless152w/$f headless152x/$f || echo "DIFF_FILE $f"; done
for f in $(cd headless152w && find . -type f ! -name engine.js ! -name .ok | sort); do cmp -s headless152w/$f headless152x/$f || echo "DIFF_ANY $f"; done
diff out/dot-npb.O57zf3.html out/dot-npb.O57zf4.html > out/ci4c2/diff_O57zf3_O57zf4.diff; echo "html diff lines $(grep -c '^[<>]' out/ci4c2/diff_O57zf3_O57zf4.diff)"
diff work/ci4a3/mods_a3/tm_O53_99_zzci4a.js work/ci4c2/mods_c2/tm_O53_99_zzci4a.js > out/ci4c2/mod_diff_a3_c2.diff; echo "module diff lines $(grep -c '^[<>]' out/ci4c2/mod_diff_a3_c2.diff)"
grep -o '"output_sha256": "[a-f0-9]*"' root90/var/O57zf4/out/manifest.O53.json
echo "refused/WARNING $(grep -c 'refused\|WARNING' work/ci4/build_O57zf4.log)"
cp work/ci4/build_O57zf4.log work/ci4/hlbuild_O57zf4.log out/ci4c2/ 2>/dev/null
echo "BUILD_ZF4_DONE $(date +%T)"
