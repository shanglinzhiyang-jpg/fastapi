#!/bin/bash
# CI4 第2段.2c-2（O57zf4）：ブラウザの列。計画 CI4_S2_2c2_PLAN.md の L-T4〜L-T8（ci4k_ui8.js を O57zf3・O57zf4・O57zf3・O57zf4 → judge_c2.py）、L-T3（state_hash・canvas_qa を両方で）、L-T9（ci4_real2 を両方で）、L-T11（ci4_ui4.js の P-1 を3周）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4c2/b; mkdir -p $H; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; Z3=$S/out/dot-npb.O57zf3.html; Z4=$S/out/dot-npb.O57zf4.html
node inputs_protect.js check > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) others=[$(pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l)]"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T)"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|SAME-ALL|DONE|ERR|^O57|^PASS|^FAIL' | tail -2 | cut -c1-260; }
# L-T4〜L-T8
for k in 1 2; do for B in O57zf3 O57zf4; do CI4_DAYS=2 run browser ui8_${B}_$k 3600 node $S/work/ci4k/ci4k_ui8.js $S/out/dot-npb.$B.html $ST $H/ui8_${B}_$k.json $H/shots_${B}_$k; done; done
python3 -I $S/work/ci4k/judge_c2.py $H/ui8_O57zf3_1.json $H/ui8_O57zf4_1.json $H/ui8_O57zf3_2.json $H/ui8_O57zf4_2.json > $H/judge.txt 2>&1; echo "EXIT judge $?"; grep -E '^(PASS|FAIL|判定)' $H/judge.txt | cut -c1-200
# L-T3
for B in O57zf3 O57zf4; do for d in 1 0; do run browser sh_${B}_d$d 2400 node state_hash.js $S/out/dot-npb.$B.html $ST 6 $d; done; done
for d in 1 0; do python3 -I -c "
import json,sys
def g(f):
    L=[l for l in open(f,encoding='utf-8',errors='replace') if l.startswith('{') and '\"hash\"' in l]
    j=json.loads(L[-1]); return (j['hash'],j['simRandPerDay'],j['uiRandPerDay'],len(j['errors']))
a=g(sys.argv[1]); b=g(sys.argv[2]); print('state_hash d'+sys.argv[3], 'hash・試合の乱数・誤り', 'same' if a[0]==b[0] and a[1]==b[1] and a[3]==b[3] else 'DIFF', '画面の乱数', 'same' if a[2]==b[2] else 'DIFF', a, b)
" $H/sh_O57zf3_d$d.log $H/sh_O57zf4_d$d.log $d; done | tee $H/sh_cmp.txt
for B in O57zf3 O57zf4; do run browser qa_$B 3600 node $K/canvas_qa.js $S/out/dot-npb.$B.html $ST $H/qa_$B --screens live,catcher,card --widths 390,360,320 --orient portrait --dpr 2; done
node $K/qa_diff.js $H/qa_O57zf3/report.json $H/qa_O57zf4/report.json > $H/qa_diff.log 2>&1; echo "EXIT qa_diff $?"; tail -5 $H/qa_diff.log
# L-T9（real）
for i in $(seq 1 240); do [ -s $S/out/ci4c2/a/quick.json ] && break; sleep 30; done; [ -s $S/out/ci4c2/a/quick.json ] || echo "WAIT quick.json なし"
run browser real_O57zf3 3600 node $S/work/ci4b/ci4_real2.js $Z3 $SV $S/out/ci4a3/a/quick.json $H/real_O57zf3.json
run browser real_O57zf4 3600 node $S/work/ci4b/ci4_real2.js $Z4 $SV $S/out/ci4c2/a/quick.json $H/real_O57zf4.json
python3 -I -c "
import json,sys
from collections import Counter
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
A={c['id']:c['st'] for c in a['checks']};B={c['id']:c['st'] for c in b['checks']}
print('O57zf3',dict(Counter(A.values())),'O57zf4',dict(Counter(B.values())))
d=[(k,A.get(k),B.get(k)) for k in sorted(set(A)|set(B)) if A.get(k)!=B.get(k)]
print('合否がちがう',len(d)); [print(' ',x) for x in d]
" $H/real_O57zf3.json $H/real_O57zf4.json > $H/real_cmp.txt 2>&1; echo "EXIT real_cmp $?"; head -2 $H/real_cmp.txt
# L-T11
for k in 1 2 3; do for B in O57zf3 O57zf4; do CI4_DAYS=2 run browser ui4_${B}_$k 7200 node ci4_ui4.js $S/out/dot-npb.$B.html $ST $H/ui4_${B}_$k.json $H/shots_ui4_${B}_$k; done; done
python3 -I - $H > $H/p1_cmp.txt 2>&1 <<'P'
import json,sys,statistics as st
H=sys.argv[1]; R={}
for B in ['O57zf3','O57zf4']:
  F=[];D=[];P=[]
  for k in (1,2,3):
    try: d=json.load(open(f'{H}/ui4_{B}_{k}.json'))
    except Exception as e: print('MISSING',B,k,e); continue
    c=[x for x in d['checks'] if x['id']=='P-1']
    if not c: print('NO P-1',B,k); continue
    v=c[0]['v']; F+= [x for x in v['firsts'] if x is not None]; D+=v['redraws']; P.append(c[0]['st'])
  R[B]=(F,D,P); print(B,'firsts',F,'redraws',D,'P-1',P)
f3,f4=st.median(R['O57zf3'][0]),st.median(R['O57zf4'][0]); d3,d4=st.median(R['O57zf3'][1]),st.median(R['O57zf4'][1])
print('中央 1回目',f3,f4,'比',round(f4/f3,3),'描きなおし',d3,d4,'比',round(d4/d3,3))
print('L-T11','PASS' if f4<=f3*1.1 and d4<=d3*1.1 else 'FAIL')
P
echo "EXIT p1_cmp $?"; tail -2 $H/p1_cmp.txt
echo "CI4C2_B_DONE $(date +%T)"
