#!/bin/bash
# CI4 本体B-1（O57zg1・headless156）：ヘッドレスの試験の列。計画 deliveries/CI4/本体B/CI4_BODY_B_PLAN.md の B1-T2（same_hl・quick・fix2・memo・own2）・
# B1-T3（ci4_shB）・B1-T6（ci4_shA の A-T7）・B1-T7（A3-T2〜T5：ci4_a3n1・ci4_a3 t3,t5,t5c・ci4_shA2 t8…）・B1-T9（perf_a4 を5周）。前の版は headless155（O57zf9）。
# 前の版の quick・fix2・memo は修正51-2 の列の出力（同じ入力 real_2004_G_O57wa）を使う。own2・shB・shA・n1・a3・shA2・perf は両方の版で回す。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4b1/t/a; mkdir -p $H; W4=$S/work/ci4a4; W3=$S/work/ci4a3; W2=$S/work/ci4a2
SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; TA=/home/user/fastapi/deliveries/CI4/本体A/道具; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts; F=$S/out/f512/t
trap 'echo "B1T_A_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs_a.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh hl timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^(PASS|FAIL|UNVERIFIED) |SAME-ALL|^ERR|PERF|SUMMARY' | cut -c1-220 | tail -8; }
cmpst() { python3 -I -c "
import json,sys
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
def st(d):
  L=d.get('checks') or d.get('results') or []
  return {(c.get('id') or c.get('name')):(c.get('st') or c.get('status')) for c in L}
A,B=st(a),st(b); from collections import Counter
print(sys.argv[3],dict(Counter(A.values())),sys.argv[4],dict(Counter(B.values())))
d=[(k,A.get(k),B.get(k)) for k in sorted(set(A)|set(B)) if A.get(k)!=B.get(k)]
print('合否がちがう',len(d))
for x in d: print(' ',x)
" "$@"; }
# B1-T2
run same_hl 5400 node $K/same_hl.js ../headless156 ../headless155
run quick_156 3600 node ci4_quick.js ../headless156 $SV $H/quick_156.json
python3 -I $S/work/ci4e/t22/qcmp22.py $F/quick_155.json $H/quick_156.json > $H/qcmp22.txt 2>&1; echo "EXIT qcmp22 $?"; grep -a 'ちがう所' $H/qcmp22.txt | tail -1
run fix2_156 3600 node ci4_fix2.js ../headless156 $SV $H/fix2_156.json
cmpst $F/fix2_155.json $H/fix2_156.json 155 156 > $H/fix2_cmp.txt 2>&1; echo "EXIT fix2_cmp $?"; head -2 $H/fix2_cmp.txt
run memo_156 3600 node ci4_memo.js ../headless156 $H/memo_156.json --save $SV
cmpst $F/memo_155.json $H/memo_156.json 155 156 > $H/memo_cmp.txt 2>&1; echo "EXIT memo_cmp $?"; head -2 $H/memo_cmp.txt
for V in 155 156; do run own2_$V 3600 node ci4_own2.js ../headless$V $H/own2_$V.json --save $ST --games 2 --seed 31; done
cmpst $H/own2_155.json $H/own2_156.json 155 156 > $H/own2_cmp.txt 2>&1; echo "EXIT own2_cmp $?"; head -2 $H/own2_cmp.txt
# B1-T6（ci4_shA の A-T7。A-T5・A-T6・A-T8 も一緒に出るので、両方の版の合否を比べる）
for V in 155 156; do mkdir -p $H/tmpA_$V; run shA_$V 3600 node $TA/ci4_shA.js ../headless$V $H/shA_$V.json --seed 31 --games 2 --tmp $H/tmpA_$V; done
cmpst $H/shA_155.json $H/shA_156.json 155 156 > $H/shA_cmp.txt 2>&1; echo "EXIT shA_cmp $?"; head -2 $H/shA_cmp.txt
# B1-T7（A3-T2・A3-T3・A3-T5・A3-T4）
for V in 155 156; do run n1_$V 1800 node $W3/ci4_a3n1.js ../headless$V $H/n1_$V.json; mkdir -p $H/tmpA3_$V $H/tmpA2_$V
  run a3_$V 5400 node $W3/ci4_a3.js ../headless$V $H/a3_$V.json --parts t3,t5,t5c --tmp $H/tmpA3_$V
  run shA2_$V 3600 node --expose-gc $W2/ci4_shA2.js ../headless$V $H/shA2_$V.json --parts t8ab,t8c,t8d,t8e,t8h --tmp $H/tmpA2_$V; done
for t in a3 shA2; do cmpst $H/${t}_155.json $H/${t}_156.json 155 156 > $H/${t}_cmp.txt 2>&1; echo "EXIT ${t}_cmp $?"; head -2 $H/${t}_cmp.txt; done
# n1（A3-T2）は checks が無いので、判定の欄（試合・球・残った記録・作りなおし・要約の試合・再現）を両方の版で並べる。A3-T2 の (a)〜(c) も書く
python3 -I -c "
import json,sys
K=['games','pitches','live','rebuilt','summaryGames','reproduced']
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
for n,d in (('155',a),('156',b)): print(n,{k:d.get(k) for k in K},'A3-T2(a)',d.get('pitches')==d.get('live'),'(b)',d.get('summaryGames')==3,'(c)',d.get('rebuilt')==0)
print('欄がちがう',sum(a.get(k)!=b.get(k) for k in K))
" $H/n1_155.json $H/n1_156.json > $H/n1_cmp.txt 2>&1; echo "EXIT n1_cmp $?"; tail -1 $H/n1_cmp.txt
rm -rf $H/tmpA_155 $H/tmpA_156 $H/tmpA3_155 $H/tmpA3_156 $H/tmpA2_155 $H/tmpA2_156
# B1-T3
for V in 155 156; do run shB_$V 7200 node --expose-gc $TA/ci4_shB.js ../headless$V $H/shB_$V.json; done
cmpst $H/shB_155.json $H/shB_156.json 155 156 > $H/shB_cmp.txt 2>&1; echo "EXIT shB_cmp $?"; head -2 $H/shB_cmp.txt
# B1-T9（ヘッドレス。本体A-4 の A4-T10 の測り方：perf_a4 を版・モードの順を入れかえて5周）
for k in 1 2 3 4 5; do for M in legacy shadow; do for V in 155 156; do run perf_${V}_${M}_$k 1800 node $W4/perf_a4.js ../headless$V $M $H/perf_${V}_${M}_$k.json; done; done; done
