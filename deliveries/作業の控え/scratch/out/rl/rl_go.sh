#!/bin/bash
# 直し版 RL1：O57zd1・headless152j を作り（O57zc9 のモジュール＋tm_O53_99_zzzzzz5relief.js）、O57zc9 との HTML の差を取る（RL-1）。
# 書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; H=out/rl; mkdir -p $H
echo "build start $(date +%T)"
rm -rf work/rl/mods_d1 && cp -r work/ci4/mods_c9 work/rl/mods_d1 && cp work/rl/tm_O53_99_zzzzzz5relief.js work/rl/mods_d1/ || { echo "RL_ASSEMBLE_FAIL $(date +%T)"; exit 1; }
TPL=headless147 bash work/ci4/rbc.sh O57zd1 work/rl/mods_d1 headless152j || { echo "RL_BUILD_FAIL $(date +%T)"; exit 1; }
grep -E "refused|WARNING" work/ci4/build_O57zd1.log && { echo "RL_BUILD_WARN"; exit 1; }
nice -n 10 diff out/dot-npb.O57zc9.html out/dot-npb.O57zd1.html > $H/diff_O57zc9_O57zd1.diff; echo "EXIT diff_html $? lines=$(grep -c '^[<>]' $H/diff_O57zc9_O57zd1.diff) del=$(grep -c '^<' $H/diff_O57zc9_O57zd1.diff) add=$(grep -c '^>' $H/diff_O57zc9_O57zd1.diff)"
grep '^>' $H/diff_O57zc9_O57zd1.diff | sed 's/^> //' > $H/added.txt; python3 -I - $H/added.txt work/rl/tm_O53_99_zzzzzz5relief.js <<'PY'
import sys
a=open(sys.argv[1],encoding='utf-8').read().split('\n'); m=open(sys.argv[2],encoding='utf-8').read().split('\n')
a=[x for x in a if x.strip()]; mm=set(x for x in m if x.strip())
extra=[x for x in a if x not in mm]
print('added_nonblank',len(a),'not_in_module',len(extra))
for x in extra[:10]: print('  EXTRA',x[:160])
PY
grep -o "\"output_sha256\": \"[a-f0-9]*\"" root90/var/O57zd1/out/manifest.O53.json 2>/dev/null
echo "RL_BUILD_DONE $(date +%T)"
