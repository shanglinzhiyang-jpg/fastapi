#!/bin/bash
# CI4 本体 第A段（O57zf1・headless152u）：ヘッドレスの列。計画 work/ci4h/CI4_BODY_A_PLAN.md の A-T2（legacy の非干渉：same_hl・quick・fix2・memo・own2 を 152t と比べる）・A-T11（fix2・memo）。ci4g1_a.sh の写しから変えた。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4h1/a; mkdir -p $H; SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; G1=$S/out/ci4g1/a
node inputs_protect.js check > $H/inputs_a.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|SAME-ALL|PASS|FAIL|UNVERIFIED|_DONE' | tail -1 | cut -c1-200; }
cmpst() { python3 -I -c "
import json,sys
from collections import Counter
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
A={c['id']:c['st'] for c in a['checks']};B={c['id']:c['st'] for c in b['checks']}
print(sys.argv[3],dict(Counter(A.values())),sys.argv[4],dict(Counter(B.values())))
d=[(k,A.get(k),B.get(k)) for k in sorted(set(A)|set(B)) if A.get(k)!=B.get(k)]
print('合否がちがう',len(d)); [print(' ',x) for x in d]
" "$@"; }
run hl same_hl 5400 node /home/user/fastapi/.claude/skills/dot-npb-design/scripts/same_hl.js ../headless152u ../headless152t
run hl quick 3600 node ci4_quick.js ../headless152u $SV $H/quick.json
python3 -I $S/work/ci4e/t22/qcmp22.py $G1/quick.json $H/quick.json > $H/qcmp22.txt 2>&1; echo "EXIT qcmp22 $?"; tail -1 $H/qcmp22.txt
run hl fix2_152u 3600 node ci4_fix2.js ../headless152u $SV $H/fix2_152u.json
cmpst $G1/fix2_152t.json $H/fix2_152u.json 152t 152u > $H/fix2_cmp.txt 2>&1; echo "EXIT fix2_cmp $?"; head -2 $H/fix2_cmp.txt
run hl memo_152u 3600 node ci4_memo.js ../headless152u $H/memo_152u.json --save $SV
cmpst $G1/memo_152t.json $H/memo_152u.json 152t 152u > $H/memo_cmp.txt 2>&1; echo "EXIT memo_cmp $?"; head -2 $H/memo_cmp.txt
run hl own2_152u 3600 node ci4_own2.js ../headless152u $H/own2_152u.json --save $ST --games 2 --seed 31
cmpst $G1/own2_152t.json $H/own2_152u.json 152t 152u > $H/own2_cmp.txt 2>&1; echo "EXIT own2_cmp $?"; head -3 $H/own2_cmp.txt
echo "CI4H1_A_DONE $(date +%T)"
