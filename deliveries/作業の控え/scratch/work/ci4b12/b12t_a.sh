#!/bin/bash
# CI4 本体B-1-2（O57zg3・headless160）：ヘッドレスの試験の列。計画 deliveries/CI4/本体B/CI4_BODY_B12_PLAN.md §5 の B12-T2（same_hl・quick・fix2・memo・own2）・
# B12-T3（ci4_shB）・B12-T6（ci4_shA の A-T7）・B12-T7（A3-T2〜T5：ci4_a3n1・ci4_a3 t3,t5,t5c・ci4_shA2 t8… と、b12_t7r.js〔再開した試合の記録の lg と評価〕）・
# B12-T9（perf_a4 を5周）。本体B-1 の b1t_a.sh の写しで、版の名前を変えた。前の版は headless159（engine.js は headless161 と同じ。計画 §8.5）。
# 159 の quick・fix2・memo・own2 は第2段.2b-5 の列の出力（out/b2b5/a。同じ道具・同じ引数）を使う。shB・shA・n1・a3・shA2・t7r・perf は両方の版で回す。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4b12/t/a; mkdir -p $H; W4=$S/work/ci4a4; W3=$S/work/ci4a3; W2=$S/work/ci4a2
SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; TA=/home/user/fastapi/deliveries/CI4/本体A/道具; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts; F=$S/out/b2b5/a
TB=/home/user/fastapi/deliveries/CI4/本体B/道具/b12
trap 'echo "B12T_A_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs_a.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local c=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh $c timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^(PASS|FAIL|UNVERIFIED) |SAME-ALL|^ERR|PERF|SUMMARY|_DONE' | cut -c1-220 | tail -8; }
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
# B12-T7 の追加（再開した試合の記録の lg と評価）
for V in 159 160; do run hl t7r_$V 3600 node $TB/b12_t7r.js ../headless$V $H/t7r_$V.json --seed 31 --pre 2; done
# B12-T2
run hl same_hl 5400 node $K/same_hl.js ../headless160 ../headless159
run hl quick_160 3600 node ci4_quick.js ../headless160 $SV $H/quick_160.json
python3 -I $S/work/ci4e/t22/qcmp22.py $F/quick_159.json $H/quick_160.json > $H/qcmp22.txt 2>&1; echo "EXIT qcmp22 $?"; grep -a 'ちがう所' $H/qcmp22.txt | tail -1
run hl fix2_160 3600 node ci4_fix2.js ../headless160 $SV $H/fix2_160.json
cmpst $F/fix2_159.json $H/fix2_160.json 159 160 > $H/fix2_cmp.txt 2>&1; echo "EXIT fix2_cmp $?"; head -2 $H/fix2_cmp.txt
run hl memo_160 3600 node ci4_memo.js ../headless160 $H/memo_160.json --save $SV
cmpst $F/memo_159.json $H/memo_160.json 159 160 > $H/memo_cmp.txt 2>&1; echo "EXIT memo_cmp $?"; head -2 $H/memo_cmp.txt
run hl own2_160 3600 node ci4_own2.js ../headless160 $H/own2_160.json --save $ST --games 2 --seed 31
cmpst $F/own2_159.json $H/own2_160.json 159 160 > $H/own2_cmp.txt 2>&1; echo "EXIT own2_cmp $?"; head -2 $H/own2_cmp.txt
# B12-T6（ci4_shA の A-T7。A-T5・A-T6・A-T8 も一緒に出るので、両方の版の合否を比べる）
for V in 159 160; do mkdir -p $H/tmpA_$V; run hl shA_$V 3600 node $TA/ci4_shA.js ../headless$V $H/shA_$V.json --seed 31 --games 2 --tmp $H/tmpA_$V; done
cmpst $H/shA_159.json $H/shA_160.json 159 160 > $H/shA_cmp.txt 2>&1; echo "EXIT shA_cmp $?"; head -2 $H/shA_cmp.txt
# B12-T7（A3-T2・A3-T3・A3-T5・A3-T4）
for V in 159 160; do run hl n1_$V 1800 node $W3/ci4_a3n1.js ../headless$V $H/n1_$V.json; mkdir -p $H/tmpA3_$V $H/tmpA2_$V
  run hl a3_$V 5400 node $W3/ci4_a3.js ../headless$V $H/a3_$V.json --parts t3,t5,t5c --tmp $H/tmpA3_$V
  run hl shA2_$V 3600 node --expose-gc $W2/ci4_shA2.js ../headless$V $H/shA2_$V.json --parts t8ab,t8c,t8d,t8e,t8h --tmp $H/tmpA2_$V; done
for t in a3 shA2; do cmpst $H/${t}_159.json $H/${t}_160.json 159 160 > $H/${t}_cmp.txt 2>&1; echo "EXIT ${t}_cmp $?"; head -2 $H/${t}_cmp.txt; done
python3 -I -c "
import json,sys
K=['games','pitches','live','rebuilt','summaryGames','reproduced']
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
for n,d in (('159',a),('160',b)): print(n,{k:d.get(k) for k in K},'A3-T2(a)',d.get('pitches')==d.get('live'),'(b)',d.get('summaryGames')==3,'(c)',d.get('rebuilt')==0)
print('欄がちがう',sum(a.get(k)!=b.get(k) for k in K))
" $H/n1_159.json $H/n1_160.json > $H/n1_cmp.txt 2>&1; echo "EXIT n1_cmp $?"; tail -1 $H/n1_cmp.txt
rm -rf $H/tmpA_159 $H/tmpA_160 $H/tmpA3_159 $H/tmpA3_160 $H/tmpA2_159 $H/tmpA2_160
# B12-T3（ci4_shB はメモリを多く使う〔第3段.2 で約 6.8GB〕ので、heavy.sh の種類を zh にする）
for V in 159 160; do run zh shB_$V 7200 node --expose-gc $TA/ci4_shB.js ../headless$V $H/shB_$V.json; done
cmpst $H/shB_159.json $H/shB_160.json 159 160 > $H/shB_cmp.txt 2>&1; echo "EXIT shB_cmp $?"; head -2 $H/shB_cmp.txt
# B12-T9（ヘッドレス。本体A-4 の A4-T10 の測り方：perf_a4 を版・モードの順を入れかえて5周）
for k in 1 2 3 4 5; do for M in legacy shadow; do for V in 159 160; do run hl perf_${V}_${M}_$k 1800 node $W4/perf_a4.js ../headless$V $M $H/perf_${V}_${M}_$k.json; done; done; done
