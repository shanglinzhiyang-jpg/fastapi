#!/bin/bash
# CI4 本体A-2：A2-T12（ブラウザ）の測りなおし（c2）。1回目（out/ci4a2/c/）は4周のうち1〜2周目が、作った側の A-3 の試験（a3_t2・diag_2011）と重なった。
#   基準は計画 §2 の A2-T12 のまま（変えない）。1回目の結果（不合格）は消さずに報告に残し、この測りなおしの結果を並べて書く。
#   本体A-3 の重い試験の列の終わり（CI4A3_A_DONE）と、heavy.sh で動く試験が無いことを待って始める。r110 はこの列の終わり（CI4A2_C2_DONE）を待つ（out/r110/wait_go3.sh）。
#   順：O57ze7・O57zf2（legacy）・O57zf2（shadow）・O57zf3（legacy、参考。判定に使わない）を4回くり返す。各回の始めと終わりに、ほかの node が動いていたかを書く。
#   どの終わり方でも CI4A2_C2_DONE を出す。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4a2/c2; mkdir -p $H; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
ST=$S/out/r76/pq_state.json; STS=$S/out/ci4h1/b/pq_state_shadow.json; Z=$S/out/dot-npb.O57zf2.html; Z7=$S/out/dot-npb.O57ze7.html; Z3=$S/out/dot-npb.O57zf3.html
trap 'echo "CI4A2_C2_DONE $(date +%T)"' EXIT
busyq() { pgrep -f "^bash (\S*/)?heavy\.sh( |$)" > /dev/null; }
echo "==> wait CI4A3_A_DONE $(date +%T)"
for i in $(seq 1 2880); do grep -q CI4A3_A_DONE $S/out/ci4a3/ci4a3_a.out 2>/dev/null && ! busyq && break; sleep 30; done
grep -q CI4A3_A_DONE $S/out/ci4a3/ci4a3_a.out 2>/dev/null || { echo "WAIT 待ちが終わらない（測らなかった）"; exit 1; }
node inputs_protect.js check > $H/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
others() { pgrep -af "^node " | grep -v browser_perf | cut -c1-120 | head -3 | tr '\n' ';'; }
run() { local n=$1; shift; echo "==> $n $(date +%T) others=[$(others)]"; bash heavy.sh browser timeout 2400 "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(others)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY' | cut -c1-260; }
for k in 1 2 3 4; do for B in O57ze7 O57zf2 O57zf2sh O57zf3; do f=$Z; s=$ST; [ $B = O57ze7 ] && f=$Z7; [ $B = O57zf3 ] && f=$Z3; [ $B = O57zf2sh ] && s=$STS; run perf_${B}_$k node $K/browser_perf.js $f $s $H/perf_${B}_$k.json 3; done; done
python3 -I - $H > $H/perf_cmp.txt 2>&1 <<'P'
import json,sys,statistics as st,os
H=sys.argv[1]; B=['O57ze7','O57zf2','O57zf2sh','O57zf3']; S={b:[] for b in B}
for b in B:
  for k in (1,2,3,4):
    f=f'{H}/perf_{b}_{k}.json'
    if not os.path.exists(f): print('MISSING',f); continue
    S[b].append(json.load(open(f))['summary'])
K=['bootReadyMs','loadStateMs','saveMs','dayMs','frameMedianMs','heapAfterDaysMB','listenersAfterDays']
for k in K: print(k,'4回の値',{b:[s[k] for s in S[b]] for b in B})
med={b:{k:st.median([s[k] for s in S[b]]) for k in K} for b in B if len(S[b])==4}
if any(b not in med for b in B[:3]): print('A2-T12 ブラウザ（測りなおし） 測れなかった FAIL'); sys.exit(0)
Z=med['O57ze7']
for k in K: print(k,'4回の中央',{b:med[b][k] for b in med},'legacy/ze7',round(med['O57zf2'][k]/Z[k],3) if Z[k] else None,'shadow/legacy',round(med['O57zf2sh'][k]/med['O57zf2'][k],3) if med['O57zf2'][k] else None,'参考 zf3/ze7',round(med['O57zf3'][k]/Z[k],3) if 'O57zf3' in med and Z[k] else None)
def chk(L): return [('起動',L['bootReadyMs']<=Z['bootReadyMs']*1.05),('セーブの読みこみ',L['loadStateMs']<=Z['loadStateMs']*1.05),('セーブ',L['saveMs']<=Z['saveMs']*1.05),('1日',L['dayMs']<=Z['dayMs']*1.02),('1フレーム',L['frameMedianMs']<=Z['frameMedianMs']*1.10),('5日後のヒープ',L['heapAfterDaysMB']<=Z['heapAfterDaysMB']+5)]
c=chk(med['O57zf2'])
for n,o in c: print('A2-T12 ブラウザ（測りなおし） legacy',n,'PASS' if o else 'FAIL')
print('A2-T12 ブラウザ（測りなおし） legacy の予算 全体','PASS' if all(o for _,o in c) else 'FAIL')
L=med['O57zf2'];Sh=med['O57zf2sh']
print('A2-T12 ブラウザ（測りなおし） shadow の1フレームの間隔','PASS' if Sh['frameMedianMs']<=L['frameMedianMs']*1.10 else 'FAIL', round(Sh['frameMedianMs']/L['frameMedianMs'],3))
if 'O57zf3' in med:
  for n,o in chk(med['O57zf3']): print('参考（判定に使わない） O57zf3 legacy',n,'予算の内' if o else '予算の外')
print('errors',{b:[e for s in S[b] for e in s['errors']] for b in B})
P
echo "EXIT perf_cmp $?"; cat $H/perf_cmp.txt
