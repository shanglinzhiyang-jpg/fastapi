#!/bin/bash
# CI4 本体A-3：O57zf3（mods_a3＝mods_a2 の tm_O53_99_zzci4b.js を fix_a3.py で直した物）と headless152w（雛形 headless152v。headless-api.js・README は 152v のまま）を組み立てる。書いた時刻はファイルの保存の時刻を見ること
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; mkdir -p out/ci4a3
echo "==> build $(date +%T)"
TPL=headless152v bash work/ci4/rbc.sh O57zf3 work/ci4a3/mods_a3 headless152w; rc=$?; echo "EXIT rbc $rc"; [ $rc -eq 0 ] || exit 1
for f in $(cd headless152v && ls *.js *.mjs *.md 2>/dev/null); do [ "$f" = engine.js ] && continue; cmp -s headless152v/$f headless152w/$f || echo "DIFF_FILE $f"; done
diff out/dot-npb.O57zf2.html out/dot-npb.O57zf3.html > out/ci4a3/diff_O57zf2_O57zf3.diff; echo "html diff lines $(grep -c '^[<>]' out/ci4a3/diff_O57zf2_O57zf3.diff)"
diff work/ci4a2/mods_a2/tm_O53_99_zzci4b.js work/ci4a3/mods_a3/tm_O53_99_zzci4b.js > out/ci4a3/mod_diff_a2_a3.diff; echo "module diff lines $(grep -c '^[<>]' out/ci4a3/mod_diff_a2_a3.diff)"
grep -o '"output_sha256": "[a-f0-9]*"' root90/var/O57zf3/out/manifest.O53.json
echo "refused/WARNING $(grep -c 'refused\|WARNING' work/ci4/build_O57zf3.log)"
echo "BUILD_ZF3_DONE $(date +%T)"
