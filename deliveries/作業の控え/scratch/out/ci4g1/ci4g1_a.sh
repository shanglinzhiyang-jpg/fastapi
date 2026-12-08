#!/bin/bash
# CI4 第2段.2b-4（O57ze7・headless152t）：ヘッドレスの列。計画 work/ci4g/CI4_S2_2b4_PLAN.md の J-T2・J-T6b（152s との答えの一致）・J-T8・J-T10（fix2・memo）。ci4f1_a.sh の写しから変えた。書いた時刻はファイルの保存の時刻を見ること。
#   2.2c-1 の性能の測り（ci4f1_b の perf）を乱さないように、CI4F1_B_DONE を待ってから始める。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4g1/a; mkdir -p $H; SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; E5=$S/out/ci4e5/a; F1=$S/out/ci4f1/a
for i in $(seq 1 480); do grep -q CI4F1_B_DONE $S/out/ci4f1/ci4f1_b.out 2>/dev/null && grep -q CI4F1_A_DONE $S/out/ci4f1/ci4f1_a.out 2>/dev/null && break; sleep 30; done
grep -q CI4F1_B_DONE $S/out/ci4f1/ci4f1_b.out || { echo "WAIT_TIMEOUT ci4f1"; exit 1; }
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
run hl same_hl 5400 node /home/user/fastapi/.claude/skills/dot-npb-design/scripts/same_hl.js ../headless152t ../headless152s
run hl quick 3600 node ci4_quick.js ../headless152t $SV $H/quick.json
python3 -I $S/work/ci4e/t22/qcmp22.py $F1/quick.json $H/quick.json > $H/qcmp22.txt 2>&1; echo "EXIT qcmp22 $?"; tail -1 $H/qcmp22.txt
run hl own4_152s 3600 node ci4_own4.js ../headless152s $H/own4_152s.json --save $ST --html $S/out/dot-npb.O57ze6.html --games 2 --seed 31 --pa 15
python3 -I -c "
import json,sys
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
print('J-T6b 本物の答えの hash 152s',a['data'].get('baseHash'),'152t',b['data'].get('baseHash'),'same' if a['data'].get('baseHash')==b['data'].get('baseHash') else 'DIFF')
print('realCut 152s',a['data'].get('realCut',{}).get('real'),'152t',b['data'].get('realCut',{}).get('real'))
" $H/own4_152s.json $H/own4_152t.json > $H/own4_cmp.txt 2>&1; echo "EXIT own4_cmp $?"; cat $H/own4_cmp.txt | cut -c1-240
run hl own2_152t 3600 node ci4_own2.js ../headless152t $H/own2_152t.json --save $ST --games 2 --seed 31
cmpst $E5/own2_152r.json $H/own2_152t.json 152r 152t > $H/own2_cmp.txt 2>&1; head -2 $H/own2_cmp.txt
run hl own3_152t 3600 node ci4_own3.js ../headless152t $H/own3_152t.json --save $ST --games 2 --seed 31 --pa 15
cmpst $E5/own3_152r.json $H/own3_152t.json 152r 152t > $H/own3_cmp.txt 2>&1; cat $H/own3_cmp.txt | head -6
run hl own_152t 3600 node ci4_own.js ../headless152t $H/own_152t.json --save $ST --games 2 --seed 31 --keys cut
cmpst $E5/own_152r.json $H/own_152t.json 152r 152t > $H/own_cmp.txt 2>&1; head -2 $H/own_cmp.txt
run hl fix2_152t 3600 node ci4_fix2.js ../headless152t $SV $H/fix2_152t.json
cmpst $F1/fix2_152s.json $H/fix2_152t.json 152s 152t > $H/fix2_cmp.txt 2>&1; echo "EXIT fix2_cmp $?"; head -2 $H/fix2_cmp.txt
run hl memo_152t 3600 node ci4_memo.js ../headless152t $H/memo_152t.json --save $SV
cmpst $F1/memo_152s.json $H/memo_152t.json 152s 152t > $H/memo_cmp.txt 2>&1; echo "EXIT memo_cmp $?"; head -2 $H/memo_cmp.txt
echo "CI4G1_A_DONE $(date +%T)"
