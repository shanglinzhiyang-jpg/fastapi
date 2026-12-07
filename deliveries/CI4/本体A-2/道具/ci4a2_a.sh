#!/bin/bash
# CI4 本体A-2（O57zf2・headless152v）：ヘッドレスの重い列。計画 deliveries/CI4/本体A-2/CI4_BODY_A2_PLAN.md の A2-T2（same_hl・quick・fix2・memo・own2 を 152u と比べる）・A2-T5〜T8(g)（本体A の ci4_shA.js を 152v で回し、152u と合否を比べる）・A2-T9(a)(b)（1シーズン）・A2-T13（fix2・memo）。ci4h1_a.sh の写しから変えた。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4a2/a; mkdir -p $H; SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; U=$S/out/ci4h1/a; TA=/home/user/fastapi/deliveries/CI4/本体A/道具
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
run hl shA_152v 3600 node $TA/ci4_shA.js ../headless152v $H/shA_152v.json --seed 31 --games 2 --tmp $H/tmpA
cmpst $U/shA.json $H/shA_152v.json 152u 152v > $H/shA_cmp.txt 2>&1; echo "EXIT shA_cmp $?"; head -3 $H/shA_cmp.txt
run hl season 5400 node --expose-gc ../work/ci4a2/ci4_shA2.js ../headless152v $H/season.json --season
run hl same_hl 5400 node /home/user/fastapi/.claude/skills/dot-npb-design/scripts/same_hl.js ../headless152v ../headless152u
run hl quick 3600 node ci4_quick.js ../headless152v $SV $H/quick.json
python3 -I $S/work/ci4e/t22/qcmp22.py $U/quick.json $H/quick.json > $H/qcmp22.txt 2>&1; echo "EXIT qcmp22 $?"; tail -1 $H/qcmp22.txt
run hl fix2_152v 3600 node ci4_fix2.js ../headless152v $SV $H/fix2_152v.json
cmpst $U/fix2_152u.json $H/fix2_152v.json 152u 152v > $H/fix2_cmp.txt 2>&1; echo "EXIT fix2_cmp $?"; head -2 $H/fix2_cmp.txt
run hl memo_152v 3600 node ci4_memo.js ../headless152v $H/memo_152v.json --save $SV
cmpst $U/memo_152u.json $H/memo_152v.json 152u 152v > $H/memo_cmp.txt 2>&1; echo "EXIT memo_cmp $?"; head -2 $H/memo_cmp.txt
run hl own2_152v 3600 node ci4_own2.js ../headless152v $H/own2_152v.json --save $ST --games 2 --seed 31
cmpst $U/own2_152u.json $H/own2_152v.json 152u 152v > $H/own2_cmp.txt 2>&1; echo "EXIT own2_cmp $?"; head -3 $H/own2_cmp.txt
echo "CI4A2_A_DONE $(date +%T)"
