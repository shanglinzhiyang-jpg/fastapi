#!/bin/bash
# CI4 第1段.3（O57zd4・headless152m）：ヘッドレスの列。計画 work/ci4d/CI4_S1_3_PLAN.md の C-T2・C-T3。書いた時刻はファイルの保存の時刻を見ること。
#   C-T2：same_hl（headless152m と headless152l）。C-T3：ci4_fix（fixture）を 152l と 152m の両方で回して合否を比べる。ci4_quick を 152m で回し、152l の出力（out/ci4c/a/quick.json）と audcmp で比べる。
#   重い試験は heavy.sh の先着順。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4d/a; mkdir -p $H; SV=../work/ci4/in/real_2004_G_O57wa.json
node inputs_protect.js check > $H/inputs_a.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|SAME-ALL|PASS|FAIL' | tail -1 | cut -c1-200; }
run hl same_hl 5400 node /home/user/fastapi/.claude/skills/dot-npb-design/scripts/same_hl.js ../headless152m ../headless152l
run hl fix_152l 3600 node ci4_fix.js ../headless152l $SV $H/fix_152l.json
run hl fix_152m 3600 node ci4_fix.js ../headless152m $SV $H/fix_152m.json
python3 -I -c "
import json,sys
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
A={c['id']:c['st'] for c in a['checks']};B={c['id']:c['st'] for c in b['checks']}
from collections import Counter
print('152l',dict(Counter(A.values())),'152m',dict(Counter(B.values())))
d=[(k,A.get(k),B.get(k)) for k in sorted(set(A)|set(B)) if A.get(k)!=B.get(k)]
print('合否がちがう',len(d)); [print(' ',x) for x in d]
" $H/fix_152l.json $H/fix_152m.json > $H/fix_cmp.txt 2>&1; echo "EXIT fix_cmp $?"; cat $H/fix_cmp.txt | head -8
run hl quick 3600 node ci4_quick.js ../headless152m $SV $H/quick.json
python3 -I $S/work/ci4b/audcmp.py $S/out/ci4c/a/quick.json $H/quick.json > $H/audcmp.txt 2>&1; echo "EXIT audcmp $?"; tail -3 $H/audcmp.txt
echo "CI4D_A_DONE $(date +%T)"
