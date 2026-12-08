#!/bin/bash
# CI4 第2段.2c-2（O57zf4・headless152x）：ヘッドレスの列。計画 deliveries/CI4/第2段.2c2/CI4_S2_2c2_PLAN.md の L-T2（same_hl・quick・ci4_shA）と L-T9（fix2・memo）。比べる相手は headless152w（§4.5・§4.6）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4c2/a; mkdir -p $H; SV=../work/ci4/in/real_2004_G_O57wa.json; A3=$S/out/ci4a3/a; TA=/home/user/fastapi/deliveries/CI4/本体A/道具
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
run hl same_hl 5400 node /home/user/fastapi/.claude/skills/dot-npb-design/scripts/same_hl.js ../headless152x ../headless152w
run hl quick 3600 node ci4_quick.js ../headless152x $SV $H/quick.json
python3 -I $S/work/ci4e/t22/qcmp22.py $A3/quick.json $H/quick.json > $H/qcmp22.txt 2>&1; echo "EXIT qcmp22 $?"; tail -1 $H/qcmp22.txt
for V in 152w 152x; do run hl shA_$V 3600 node $TA/ci4_shA.js ../headless$V $H/shA_$V.json --seed 31 --games 2 --tmp $H/tmpA_$V; done
cmpst $H/shA_152w.json $H/shA_152x.json 152w 152x > $H/shA_cmp.txt 2>&1; echo "EXIT shA_cmp $?"; head -2 $H/shA_cmp.txt
run hl fix2_152x 3600 node ci4_fix2.js ../headless152x $SV $H/fix2_152x.json
cmpst $A3/fix2_152w.json $H/fix2_152x.json 152w 152x > $H/fix2_cmp.txt 2>&1; echo "EXIT fix2_cmp $?"; head -2 $H/fix2_cmp.txt
run hl memo_152x 3600 node ci4_memo.js ../headless152x $H/memo_152x.json --save $SV
cmpst $A3/memo_152w.json $H/memo_152x.json 152w 152x > $H/memo_cmp.txt 2>&1; echo "EXIT memo_cmp $?"; head -2 $H/memo_cmp.txt
rm -rf $H/tmpA_152w $H/tmpA_152x
echo "CI4C2_A_DONE $(date +%T)"
