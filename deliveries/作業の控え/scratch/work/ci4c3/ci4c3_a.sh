#!/bin/bash
# CI4 第2段.2c-3（O57zf8・headless154）：ヘッドレスの列。計画 deliveries/CI4/第2段.2c3/CI4_S2_2c3_PLAN.md の M-T2（same_hl・quick）と M-T7 の fix2・memo（§4.2：153 と 154 の両方を回す）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4c3/a; mkdir -p $H; SV=../work/ci4/in/real_2004_G_O57wa.json
trap 'echo "CI4C3_A_DONE $(date +%T)"' EXIT
# 修正28-2 の列（same_hl のヘッドレス）が終わるまで待つ
for i in $(seq 1 480); do pgrep -f "f282_lane.sh" > /dev/null || break; [ $i -eq 1 ] && echo "WAIT f282_lane $(date +%T)"; sleep 30; done
node inputs_protect.js check > $H/inputs_a.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|SAME-ALL|PASS|FAIL|UNVERIFIED|_DONE' | tail -1 | cut -c1-200; }
cmpst() { python3 -I -c "
import json,sys
from collections import Counter
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
A={c['id']:c['st'] for c in a['checks']};B={c['id']:c['st'] for c in b['checks']}
print(sys.argv[3],dict(Counter(A.values())),sys.argv[4],dict(Counter(B.values())))
d=[(k,A.get(k),B.get(k)) for k in sorted(set(A)|set(B)) if A.get(k)!=B.get(k)]
print('合否がちがう',len(d)); [print(' ',x) for x in d]
" "$@"; }
# M-T2
run hl same_hl 5400 node /home/user/fastapi/.claude/skills/dot-npb-design/scripts/same_hl.js ../headless154 ../headless153
for V in 153 154; do run hl quick_$V 3600 node ci4_quick.js ../headless$V $SV $H/quick_$V.json; done
python3 -I $S/work/ci4e/t22/qcmp22.py $H/quick_153.json $H/quick_154.json > $H/qcmp22.txt 2>&1; echo "EXIT qcmp22 $?"; grep -a 'ちがう所' $H/qcmp22.txt | tail -1
# M-T7（fix2・memo）
for V in 153 154; do run hl fix2_$V 3600 node ci4_fix2.js ../headless$V $SV $H/fix2_$V.json; done
cmpst $H/fix2_153.json $H/fix2_154.json 153 154 > $H/fix2_cmp.txt 2>&1; echo "EXIT fix2_cmp $?"; head -2 $H/fix2_cmp.txt
for V in 153 154; do run hl memo_$V 3600 node ci4_memo.js ../headless$V $H/memo_$V.json --save $SV; done
cmpst $H/memo_153.json $H/memo_154.json 153 154 > $H/memo_cmp.txt 2>&1; echo "EXIT memo_cmp $?"; head -2 $H/memo_cmp.txt
