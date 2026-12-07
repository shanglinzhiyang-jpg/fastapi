#!/bin/bash
# CI4 本体A-3（O57zf3・headless152w）：重い試験の列。計画 deliveries/CI4/本体A-3/CI4_BODY_A3_PLAN.md §2・§4 の A3-T3〜T8・T10。
# 本体A-2 のレーン c（A2-T12 のブラウザの測り）の終わり CI4A2_C_DONE と、heavy.sh で動く試験が無いことを待ってから、ほかと重ねずに回す。
# どの終わり方でも CI4A3_A_DONE を出す（r110 はこれを待つ）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4a3/a; mkdir -p $H; W=$S/work/ci4a3; A2=$S/out/ci4a2/a; U=$S/out/ci4h1/c
SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; TA=/home/user/fastapi/deliveries/CI4/本体A/道具
trap 'echo "CI4A3_A_DONE $(date +%T)"' EXIT
busyq() { pgrep -f "^bash (\S*/)?heavy\.sh( |$)" > /dev/null; }
echo "==> wait CI4A2_C_DONE $(date +%T)"
for i in $(seq 1 1440); do grep -q CI4A2_C_DONE $S/out/ci4a2/ci4a2_c.out 2>/dev/null && ! busyq && break; sleep 30; done
grep -q CI4A2_C_DONE $S/out/ci4a2/ci4a2_c.out 2>/dev/null || { echo "WAIT 待ちが終わらない（回さなかった）"; exit 1; }
node inputs_protect.js check > $H/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^(PASS|FAIL|INFO|UNVERIFIED) |SAME-ALL|_DONE' | cut -c1-240; }
cmpst() { python3 -I -c "
import json,sys
from collections import Counter
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
A={c['id']:c['st'] for c in a['checks']};B={c['id']:c['st'] for c in b['checks']}
print(sys.argv[3],dict(Counter(A.values())),sys.argv[4],dict(Counter(B.values())))
d=[(k,A.get(k),B.get(k)) for k in sorted(set(A)|set(B)) if A.get(k)!=B.get(k)]
print('合否がちがう',len(d)); [print(' ',x) for x in d]
" "$@"; }
run hl a3_main 5400 node $W/ci4_a3.js ../headless152w $H/a3_main.json --parts t3,t5,t5c,t8 --tmp $H/tmpA3
run hl shA2_t8 3600 node --expose-gc ../work/ci4a2/ci4_shA2.js ../headless152w $H/shA2_t8.json --parts t8ab,t8c,t8d,t8e,t8h --tmp $H/tmpA2
run hl same_hl 5400 node /home/user/fastapi/.claude/skills/dot-npb-design/scripts/same_hl.js ../headless152w ../headless152v
run hl quick 3600 node ci4_quick.js ../headless152w $SV $H/quick.json
python3 -I $S/work/ci4e/t22/qcmp22.py $A2/quick.json $H/quick.json > $H/qcmp22.txt 2>&1; echo "EXIT qcmp22 $?"; tail -1 $H/qcmp22.txt
run hl fix2_152w 3600 node ci4_fix2.js ../headless152w $SV $H/fix2_152w.json
cmpst $A2/fix2_152v.json $H/fix2_152w.json 152v 152w > $H/fix2_cmp.txt 2>&1; echo "EXIT fix2_cmp $?"; head -2 $H/fix2_cmp.txt
run hl memo_152w 3600 node ci4_memo.js ../headless152w $H/memo_152w.json --save $SV
cmpst $A2/memo_152v.json $H/memo_152w.json 152v 152w > $H/memo_cmp.txt 2>&1; echo "EXIT memo_cmp $?"; head -2 $H/memo_cmp.txt
run hl own2_152w 3600 node ci4_own2.js ../headless152w $H/own2_152w.json --save $ST --games 2 --seed 31
cmpst $A2/own2_152v.json $H/own2_152w.json 152v 152w > $H/own2_cmp.txt 2>&1; echo "EXIT own2_cmp $?"; head -3 $H/own2_cmp.txt
run hl shB 7200 node --expose-gc $TA/ci4_shB.js ../headless152w $H/shB.json
python3 -I - $U/shB.json $H/shB.json > $H/shB_cmp.txt 2>&1 <<'P'
import json,sys
u=json.load(open(sys.argv[1]));v=json.load(open(sys.argv[2]))
K=['state','rng','clock','save','ai1035','plog','done']
ok7=True; ok10=True
for y in ['2004','2011']:
    U=[r for r in u['data']['runs'] if str(r['y'])==y]; V=[r for r in v['data']['runs'] if str(r['y'])==y]
    if len(U)!=4 or len(V)!=4: print('A3-T7',y,'実行の数がちがう',len(U),len(V)); ok7=False; continue
    for a,b in zip(U,V):
        d=[k for k in K if json.dumps(a[k])!=json.dumps(b[k])]; sa=a.get('summary') or {}; sb=b.get('summary') or {}; cv=sb.get('coverage') or {}
        okr=(not d) and a['mode']==b['mode'] and sa.get('n')==sb.get('n') and b['ok'] and (b['mode']=='legacy' or (sb.get('err')==0 and cv.get('rebuilt')==0 and cv.get('dupKey')==0))
        ok7=ok7 and okr; print('A3-T7',y,b['mode'],'152u と同じ' if not d else 'DIFF '+','.join(d),'n 152u',sa.get('n'),'152w',sb.get('n'),'err',sb.get('err'),'rebuilt',cv.get('rebuilt'),'dupKey',cv.get('dupKey'),'noN',cv.get('noN'),'PASS' if okr else 'FAIL')
    lu=(U[0]['ms']+U[3]['ms'])/2; lv=(V[0]['ms']+V[3]['ms'])/2; sv=(V[1]['ms']+V[2]['ms'])/2
    r1=sv/lv; r2=lv/lu; o=r1<=1.5 and r2<=1.05; ok10=ok10 and o
    print('A3-T10 ヘッドレス（1シーズン）',y,'shadow/legacy',round(r1,3),'(1.5 以内)','legacy 152w/152u',round(r2,3),'(1.05 以内)','ms 152w',[r['ms'] for r in V],'152u',[r['ms'] for r in U],'PASS' if o else 'FAIL')
print('A3-T7 全体','PASS' if ok7 else 'FAIL'); print('A3-T10 ヘッドレス（1シーズン） 全体','PASS' if ok10 else 'FAIL')
P
echo "EXIT shB_cmp $?"; cat $H/shB_cmp.txt
for k in 1 2 3; do for V in 152v 152w; do for M in legacy shadow; do run hl perf_${V}_${M}_$k 1800 node $W/perf_a3.js ../headless$V $M $H/perf_${V}_${M}_$k.json; done; done; done
python3 -I - $H > $H/perf_cmp.txt 2>&1 <<'P'
import json,sys,os,statistics as st
H=sys.argv[1]; T={}
for v in ['152v','152w']:
  for m in ['legacy','shadow']:
    xs=[]
    for k in (1,2,3):
      f=f'{H}/perf_{v}_{m}_{k}.json'
      if os.path.exists(f): xs.append(json.load(open(f))['ms'])
    T[(v,m)]=xs; print(v,m,'3回の時間 ms',[round(x) for x in xs])
ok=True
for m in ['legacy','shadow']:
  a,b=T[('152v',m)],T[('152w',m)]
  if len(a)<3 or len(b)<3: print('A3-T10',m,'測れなかった FAIL'); ok=False; continue
  r=st.median(b)/st.median(a); o=r<=1.03; ok=ok and o; print('A3-T10 ヘッドレス（20試合）',m,'152w/152v 中央の比',round(r,3),'(1.03 以内)','PASS' if o else 'FAIL')
print('A3-T10 ヘッドレス（20試合） 全体','PASS' if ok else 'FAIL')
P
echo "EXIT perf_cmp $?"; cat $H/perf_cmp.txt
