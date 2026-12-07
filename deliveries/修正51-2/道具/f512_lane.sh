#!/bin/bash
# 修正51-2（O57zf9・headless155）の試験の列。計画 deliveries/修正51-2/修正51-2_計画.md §2。比べる相手は O57zf8・headless154。書いた時刻はファイルの保存の時刻を見ること。
#  F512-T2・T3（run 154・155 → judge）、T6、T5、T10、T7（same_hl・quick・fix2・memo）、T8（f512_br を両方の版・state_hash）、T4（長いので最後）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/f512/t; W=$S/out/f512/w; T=$S/work/f512/f512_hl.js; mkdir -p $H $W
SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; A3=$S/out/ci4c3/a
trap 'echo "F512_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|SAME-ALL|F512|PASS|FAIL|UNVERIFIED|_DONE' | tail -2 | cut -c1-260; }
cmpst() { python3 -I -c "
import json,sys
from collections import Counter
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
A={c['id']:c['st'] for c in a['checks']};B={c['id']:c['st'] for c in b['checks']}
print(sys.argv[3],dict(Counter(A.values())),sys.argv[4],dict(Counter(B.values())))
d=[(k,A.get(k),B.get(k)) for k in sorted(set(A)|set(B)) if A.get(k)!=B.get(k)]
print('合否がちがう',len(d)); [print(' ',x) for x in d]
" "$@"; }
# F512-T2・T3
run hl run_o154 3600 node $T run ../headless154 o154 $W 5
run hl run_n155 3600 node $T run ../headless155 n155 $W 5
run hl judge 1800 node $T judge $W n155 o154 $H/judge.json
# F512-T6・T5・T10
run hl t6 3600 node $T t6 ../headless155 ../headless154 $W o154 $H/t6.json
run hl t5 3600 node $T t5 ../headless155 $W n155 $H/t5.json
run hl t10 1800 node $T t10 ../headless155 ../work/f512/in/season_r47.save.json $H/t10.json
# F512-T7
run hl same_hl 5400 node /home/user/fastapi/.claude/skills/dot-npb-design/scripts/same_hl.js ../headless155 ../headless154
run hl quick_155 3600 node ci4_quick.js ../headless155 $SV $H/quick_155.json
python3 -I $S/work/ci4e/t22/qcmp22.py $A3/quick_154.json $H/quick_155.json > $H/qcmp22.txt 2>&1; echo "EXIT qcmp22 $?"; grep -a 'ちがう所' $H/qcmp22.txt | tail -1
run hl fix2_155 3600 node ci4_fix2.js ../headless155 $SV $H/fix2_155.json
cmpst $A3/fix2_154.json $H/fix2_155.json 154 155 > $H/fix2_cmp.txt 2>&1; echo "EXIT fix2_cmp $?"; head -2 $H/fix2_cmp.txt
run hl memo_155 3600 node ci4_memo.js ../headless155 $H/memo_155.json --save $SV
cmpst $A3/memo_154.json $H/memo_155.json 154 155 > $H/memo_cmp.txt 2>&1; echo "EXIT memo_cmp $?"; head -2 $H/memo_cmp.txt
# F512-T8：試合采配（両方の版）と state_hash
for B in O57zf8 O57zf9; do run browser br_$B 2400 node $S/work/f512/f512_br.js $S/out/dot-npb.$B.html $H/br_$B.json 21 2; done
for d in 1 0; do run browser sh_O57zf9_d$d 2400 node state_hash.js $S/out/dot-npb.O57zf9.html $ST 6 $d; done
for d in 1 0; do f=$S/out/ci4c3/b/sh_O57zf8_d$d.log; if [ -f $f ] && grep -q '"hash"' $f; then cp $f $H/sh_O57zf8_d$d.log; echo "REUSE sh_O57zf8_d$d（2.2c-3 の列の出力）"; else run browser sh_O57zf8_d$d 2400 node state_hash.js $S/out/dot-npb.O57zf8.html $ST 6 $d; fi; done
for d in 1 0; do python3 -I -c "
import json,sys
def g(f):
    L=[l for l in open(f,encoding='utf-8',errors='replace') if l.startswith('{') and '\"hash\"' in l]
    j=json.loads(L[-1]); return (j['hash'],j['simRandPerDay'],j['uiRandPerDay'],len(j['errors']))
a=g(sys.argv[1]); b=g(sys.argv[2]); print('state_hash d'+sys.argv[3], 'hash・試合の乱数・誤り', 'same' if a[0]==b[0] and a[1]==b[1] and a[3]==b[3] else 'DIFF', '画面の乱数', 'same' if a[2]==b[2] else 'DIFF', a, b)
" $H/sh_O57zf8_d$d.log $H/sh_O57zf9_d$d.log $d; done | tee $H/sh_cmp.txt
# F512-T4（ダブルヘッダーをさがすので長い。最後）
run hl t4 7200 node $T t4 ../headless155 $W $H/t4.json 21 40
