#!/bin/bash
# CI4 本体A-4：O57zf6（mods_a4＝第3段.1 の mods_s31 の tm_O53_99_zzci4b.js を fix_a4.py で直した物）と headless152z（雛形 headless152y。headless-live.js・README.md は fix_a4.py で直した物）を組み立てる。書いた時刻はファイルの保存の時刻を見ること
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; O=out/ci4a4b; mkdir -p $O
echo "==> build $(date +%T)"
[ -e work/ci4a4b/mods_a4 ] && { echo "STOP mods_a4 がもうある"; exit 1; }
[ -e headless152z ] && { echo "STOP headless152z がもうある"; exit 1; }
cp -r work/s31b/mods_s31 work/ci4a4b/mods_a4 || exit 1
mkdir -p headless152z && (cd headless152y && tar cf - --exclude=engine.js --exclude=.ok --exclude="*.pre_s3b" .) | (cd headless152z && tar xf -) || exit 1
python3 -I work/ci4a4/fix_a4.py work/s31b/mods_s31/tm_O53_99_zzci4b.js work/ci4a4b/mods_a4/tm_O53_99_zzci4b.js headless152y/headless-live.js headless152z/headless-live.js headless152y/README.md headless152z/README.md; rc=$?; echo "EXIT fix_a4 $rc"; [ $rc -eq 0 ] || exit 1
node --check work/ci4a4b/mods_a4/tm_O53_99_zzci4b.js && node --check headless152z/headless-live.js && echo "SYNTAX OK"
TPL=headless152y bash work/ci4/rbc.sh O57zf6 work/ci4a4b/mods_a4 headless152z; rc=$?; echo "EXIT rbc $rc"; [ $rc -eq 0 ] || exit 1
for f in $(cd headless152y && find . -type f ! -name engine.js ! -name .ok | sort); do cmp -s headless152y/$f headless152z/$f || echo "DIFF_FILE $f"; done
diff out/dot-npb.O57zf5.html out/dot-npb.O57zf6.html > $O/diff_O57zf5_O57zf6.diff; echo "html diff lines $(grep -c '^[<>]' $O/diff_O57zf5_O57zf6.diff)"
diff -rq work/s31b/mods_s31 work/ci4a4b/mods_a4
diff work/s31b/mods_s31/tm_O53_99_zzci4b.js work/ci4a4b/mods_a4/tm_O53_99_zzci4b.js > $O/mod_diff_s31_a4.diff; echo "module diff lines $(grep -c '^[<>]' $O/mod_diff_s31_a4.diff)"
diff headless152y/engine.js headless152z/engine.js > $O/engine_diff_152y_152z.diff; echo "engine diff lines $(grep -c '^[<>]' $O/engine_diff_152y_152z.diff)"
diff headless152y/headless-live.js headless152z/headless-live.js > $O/live_diff_152y_152z.diff; diff headless152y/README.md headless152z/README.md > $O/readme_diff_152y_152z.diff
grep -o '"output_sha256": "[a-f0-9]*"' root90/var/O57zf6/out/manifest.O53.json
echo "refused/WARNING $(grep -c 'refused\|WARNING' work/ci4/build_O57zf6.log)"
cp work/ci4/build_O57zf6.log work/ci4/hlbuild_O57zf6.log $O/ 2>/dev/null
echo "BUILD_ZF6_DONE $(date +%T)"
