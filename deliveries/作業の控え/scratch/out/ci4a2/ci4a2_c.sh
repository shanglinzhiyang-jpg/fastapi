#!/bin/bash
# CI4 本体A-2：時間の列（A2-T3・A2-T12）。計画 §2 の A2-T12（ブラウザは O57ze7・O57zf2 legacy・O57zf2 shadow の順を4回くり返す、各 browser_perf 3回）と、GC のあとのヒープの診断（判定に使わない）。
#   r109 の終わり（R109-DONE）と、本体A-2 の列 a・b の終わりを待ち、heavy.sh で動く試験が無いときに始める（perf2 と同じ）。r110 はこの列の終わり（CI4A2_C_DONE）を待つ（out/r110/wait_go.sh を直した）。
#   どの終わり方でも CI4A2_C_DONE を出す（r110 を止めたままにしない）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4a2/c; mkdir -p $H; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts; TA=/home/user/fastapi/deliveries/CI4/本体A/道具
ST=$S/out/r76/pq_state.json; STS=$S/out/ci4h1/b/pq_state_shadow.json; Z=$S/out/dot-npb.O57zf2.html; Z7=$S/out/dot-npb.O57ze7.html; U=$S/out/ci4h1/c
trap 'echo "CI4A2_C_DONE $(date +%T)"' EXIT
busyq() { pgrep -f "^bash (\S*/)?heavy\.sh( |$)" > /dev/null; }
echo "==> wait R109-DONE・CI4A2_A_DONE・CI4A2_B_DONE $(date +%T)"
ok() { grep -q "R109-DONE" $S/out/r109/wait_go.out 2>/dev/null && grep -q CI4A2_A_DONE $S/out/ci4a2/ci4a2_a.out 2>/dev/null && grep -q CI4A2_B_DONE $S/out/ci4a2/ci4a2_b.out 2>/dev/null; }
for i in $(seq 1 1440); do ok && ! busyq && break; sleep 30; done
ok || { echo "WAIT 待ちが終わらない（測らなかった）"; exit 1; }
node inputs_protect.js check > $H/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
busy() { busyq && echo 1 || echo 0; }
others() { pgrep -af "^node " | cut -c1-120 | head -3 | tr '\n' ';'; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) busy=$(busy) others=[$(others)]"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; echo "EXIT $n $?"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|^(PASS|FAIL|INFO) A-T(3|9)' | cut -c1-260; }
run hl shB 7200 node --expose-gc $TA/ci4_shB.js ../headless152v $H/shB.json
python3 -I - $U/shB.json $H/shB.json > $H/shB_cmp.txt 2>&1 <<'P'
import json,sys
u=json.load(open(sys.argv[1]));v=json.load(open(sys.argv[2]))
K=['state','rng','clock','save','ai1035','plog','done']
ok3=True; ok12=True
for y in ['2004','2011']:
    U=[r for r in u['data']['runs'] if str(r['y'])==y]; V=[r for r in v['data']['runs'] if str(r['y'])==y]
    if len(U)!=4 or len(V)!=4: print('A2-T3',y,'実行の数がちがう',len(U),len(V)); ok3=False; continue
    for a,b in zip(U,V):
        d=[k for k in K if json.dumps(a[k])!=json.dumps(b[k])]; sa=a.get('summary') or {}; sb=b.get('summary') or {}; cv=sb.get('coverage') or {}
        okr=(not d) and a['mode']==b['mode'] and sa.get('n')==sb.get('n') and b['ok'] and (b['mode']=='legacy' or (sb.get('err')==0 and cv.get('rebuilt')==0 and cv.get('dupKey')==0))
        ok3=ok3 and okr; print('A2-T3',y,b['mode'],'152u と同じ' if not d else 'DIFF '+','.join(d),'n',sa.get('n'),sb.get('n'),'err',sb.get('err'),'rebuilt',cv.get('rebuilt'),'dupKey',cv.get('dupKey'),'noN',cv.get('noN'),'PASS' if okr else 'FAIL')
    lu=(U[0]['ms']+U[3]['ms'])/2; lv=(V[0]['ms']+V[3]['ms'])/2; sv=(V[1]['ms']+V[2]['ms'])/2
    r1=sv/lv; r2=lv/lu; o=r1<=1.5 and r2<=1.05; ok12=ok12 and o
    print('A2-T12 ヘッドレス',y,'shadow/legacy',round(r1,3),'(1.5 以内)','legacy 152v/152u',round(r2,3),'(1.05 以内)','ms 152v',[r['ms'] for r in V],'152u',[r['ms'] for r in U],'PASS' if o else 'FAIL')
print('A2-T3 全体','PASS' if ok3 else 'FAIL'); print('A2-T12 ヘッドレス 全体','PASS' if ok12 else 'FAIL')
P
echo "EXIT shB_cmp $?"; cat $H/shB_cmp.txt
for k in 1 2 3 4; do for B in O57ze7 O57zf2 O57zf2sh; do f=$Z; s=$ST; [ $B = O57ze7 ] && f=$Z7; [ $B = O57zf2sh ] && s=$STS; run browser perf_${B}_$k 2400 node $K/browser_perf.js $f $s $H/perf_${B}_$k.json 3; done; done
for B in O57ze7 O57zf2 O57zf2sh; do f=$Z; s=$ST; [ $B = O57ze7 ] && f=$Z7; [ $B = O57zf2sh ] && s=$STS; run browser gc_$B 2400 node ../work/ci4a2/browser_perf_gc.js $f $s $H/gc_$B.json 3; done
python3 -I - $H > $H/perf_cmp.txt 2>&1 <<'P'
import json,sys,statistics as st,os
H=sys.argv[1]; B=['O57ze7','O57zf2','O57zf2sh']; S={b:[] for b in B}
for b in B:
  for k in (1,2,3,4):
    f=f'{H}/perf_{b}_{k}.json'
    if not os.path.exists(f): print('MISSING',f); continue
    S[b].append(json.load(open(f))['summary'])
K=['bootReadyMs','loadStateMs','saveMs','dayMs','frameMedianMs','heapAfterDaysMB','listenersAfterDays']
for k in K: print(k,'4回の値',{b:[s[k] for s in S[b]] for b in B})
med={b:{k:st.median([s[k] for s in S[b]]) for k in K} for b in B if len(S[b])==4}
if len(med)<3: print('A2-T12 ブラウザ 測れなかった FAIL'); sys.exit(0)
for k in K: print(k,'4回の中央',{b:med[b][k] for b in med},'legacy/ze7',round(med['O57zf2'][k]/med['O57ze7'][k],3) if med['O57ze7'][k] else None,'shadow/legacy',round(med['O57zf2sh'][k]/med['O57zf2'][k],3) if med['O57zf2'][k] else None)
L=med['O57zf2'];Z=med['O57ze7'];Sh=med['O57zf2sh']
chk=[('起動',L['bootReadyMs']<=Z['bootReadyMs']*1.05),('セーブの読みこみ',L['loadStateMs']<=Z['loadStateMs']*1.05),('セーブ',L['saveMs']<=Z['saveMs']*1.05),('1日',L['dayMs']<=Z['dayMs']*1.02),('1フレーム',L['frameMedianMs']<=Z['frameMedianMs']*1.10),('5日後のヒープ',L['heapAfterDaysMB']<=Z['heapAfterDaysMB']+5)]
for n,o in chk: print('A2-T12 ブラウザ legacy',n,'PASS' if o else 'FAIL')
print('A2-T12 ブラウザ legacy の予算 全体','PASS' if all(o for _,o in chk) else 'FAIL')
print('A2-T12 ブラウザ shadow の1フレームの間隔','PASS' if Sh['frameMedianMs']<=L['frameMedianMs']*1.10 else 'FAIL', round(Sh['frameMedianMs']/L['frameMedianMs'],3))
print('errors',{b:[e for s in S[b] for e in s['errors']] for b in B})
G={}
for b in B:
  f=f'{H}/gc_{b}.json'
  if os.path.exists(f): j=json.load(open(f)); G[b]={'heapAfterDaysMB':j['summary']['heapAfterDaysMB'],'heapAfterGCMB':j['summary']['heapAfterGCMB'],'runs':[[r['heapAfterDays']['usedMB'],r['heapAfterGC']['usedMB']] for r in j['runs']]}
print('診断（判定に使わない）GC のあとのヒープ',json.dumps(G,ensure_ascii=False))
if 'O57ze7' in G and 'O57zf2' in G: print('診断 GC のあと legacy − ze7',round(G['O57zf2']['heapAfterGCMB']-G['O57ze7']['heapAfterGCMB'],1),'MB')
P
echo "EXIT perf_cmp $?"; cat $H/perf_cmp.txt
