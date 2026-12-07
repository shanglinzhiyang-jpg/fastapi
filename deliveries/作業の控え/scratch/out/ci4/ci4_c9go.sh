#!/bin/bash
# 2026-12-07 07:25 O57zc9・headless152i を作り（ビルドのガード・警告なし）、K-5 を測り（O57z4→O57zc9 は計画の基準、O57zc8→O57zc9 は直した所だけかの確かめ）、列（a・b）を入れる。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; H=out/ci4/m; mkdir -p $H
echo "build start $(date +%T)"
rm -rf work/ci4/mods_c9 && cp -r work/ci4/mods_c8 work/ci4/mods_c9 && bash work/ci4/build_mod.sh mods_c9 || { echo "CI4_C9_ASSEMBLE_FAIL $(date +%T)"; exit 1; }
TPL=headless147 bash work/ci4/rbc.sh O57zc9 work/ci4/mods_c9 headless152i || { echo "CI4_C9_BUILD_FAIL $(date +%T)"; exit 1; }
grep -E "refused|WARNING" work/ci4/build_O57zc9.log && { echo "CI4_C9_BUILD_WARN"; exit 1; }
python3 -I work/ci4/k5.py O57z4 O57zc9 work/ci4/mods_c9/tm_O53_99_zzci4a.js $H/k5.json > $H/k5.log 2>&1; echo "EXIT k5 $?"; tail -3 $H/k5.log
# O57zc8 → O57zc9：HTML の差と、部品ごとの差（core・memo は同じはず）
nice -n 10 diff out/dot-npb.O57zc8.html out/dot-npb.O57zc9.html > $H/diff_O57zc8_O57zc9.diff; echo "EXIT diff_html $? lines=$(grep -c '^[<>]' $H/diff_O57zc8_O57zc9.diff)"
for p in core memo trk aud; do cmp -s work/ci4/src/${p}_ci4.js.bak_c8 work/ci4/src/${p}_ci4.js 2>/dev/null && echo "part $p same" || { [ -f work/ci4/src/${p}_ci4.js.bak_c8 ] && echo "part $p changed" || echo "part $p (控えなし：O57zc8 から変えていない)"; }; done | tee $H/parts.txt
diff work/ci4/mods_c8/tm_O53_99_zzci4a.js work/ci4/mods_c9/tm_O53_99_zzci4a.js > $H/diff_module_c8_c9.diff; echo "module diff lines=$(grep -c '^[<>]' $H/diff_module_c8_c9.diff)"
for x in a b; do setsid nohup bash out/ci4/ci4_c9$x.sh > out/ci4/ci4_c9$x.out 2>&1 < /dev/null & sleep 2; done
echo "CI4_C9_LAUNCHED $(date +%T)"
