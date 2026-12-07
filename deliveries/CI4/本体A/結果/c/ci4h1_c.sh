#!/bin/bash
# CI4 本体 第A段：時間の列（A-T3・A-T9・A-T10）。ci4h1_a・ci4h1_b が終わってから、1シーズン（legacy・shadow・shadow・legacy）と browser_perf（O57ze7・O57zf1 legacy・O57zf1 shadow を3回ずつ）。ほかの重い試験が動いていたかを書く。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4h1/c; mkdir -p $H; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
ST=$S/out/r76/pq_state.json; STS=$S/out/ci4h1/b/pq_state_shadow.json; Z=$S/out/dot-npb.O57zf1.html; Z7=$S/out/dot-npb.O57ze7.html
for i in $(seq 1 720); do grep -q CI4H1_A_DONE $S/out/ci4h1/ci4h1_a.out 2>/dev/null && grep -q CI4H1_B_DONE $S/out/ci4h1/ci4h1_b.out 2>/dev/null && break; sleep 30; done
node inputs_protect.js check > $H/inputs_c.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
busy() { pgrep -f "^bash (\S*/)?heavy\.sh( |$)" > /dev/null && echo 1 || echo 0; }
others() { pgrep -af "^node " | grep -v ci4_shB | cut -c1-120 | head -3 | tr '\n' ';'; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) busy=$(busy) others=[$(others)]"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|PASS|FAIL|INFO|ERR' | cut -c1-300; }
run hl shB 7200 node --expose-gc ci4_shB.js ../headless152u $H/shB.json
for B in O57ze7 O57zf1 O57zf1sh; do f=$Z; s=$ST; [ $B = O57ze7 ] && f=$Z7; [ $B = O57zf1sh ] && s=$STS; run browser perf_$B 2400 node $K/browser_perf.js $f $s $H/perf_$B.json 3; done
python3 -I -c "
import json,sys
H=sys.argv[1]; P={b:json.load(open(H+'/perf_'+b+'.json'))['summary'] for b in ['O57ze7','O57zf1','O57zf1sh']}
r=lambda a,b,k: round(P[a][k]/P[b][k],3) if P[b][k] else None
for k in ['bootReadyMs','loadStateMs','saveMs','dayMs','frameMedianMs','heapAfterDaysMB','listenersAfterDays']: print(k, {b:P[b][k] for b in P}, 'legacy/ze7', r('O57zf1','O57ze7',k), 'shadow/legacy', r('O57zf1sh','O57zf1',k))
L=P['O57zf1'];Z=P['O57ze7'];Sh=P['O57zf1sh']
ok_l = L['bootReadyMs']<=Z['bootReadyMs']*1.05 and L['loadStateMs']<=Z['loadStateMs']*1.05 and L['saveMs']<=Z['saveMs']*1.05 and L['dayMs']<=Z['dayMs']*1.02 and L['frameMedianMs']<=Z['frameMedianMs']*1.10 and L['heapAfterDaysMB']<=Z['heapAfterDaysMB']+5
ok_s = Sh['frameMedianMs']<=L['frameMedianMs']*1.10
print('A-T9 ブラウザ legacy の予算', 'PASS' if ok_l else 'FAIL'); print('A-T9 ブラウザ shadow の1フレームの間隔', 'PASS' if ok_s else 'FAIL'); print('errors', {b:P[b]['errors'] for b in P})
" $H > $H/perf_cmp.txt 2>&1; echo "EXIT perf_cmp $?"; cat $H/perf_cmp.txt
echo "CI4H1_C_DONE $(date +%T)"
