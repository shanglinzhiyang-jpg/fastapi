#!/bin/bash
# CI4 本体 第A段 A-T9（ブラウザ）の測りなおし。計画 §6.8「予算をこえたら隠さず書き、回数を増やして測りなおした結果も並べる（基準は変えない）」による。判定は列 c の perf_cmp（不合格）のまま。
#   わけ：列 c の browser_perf（各3回）で legacy の1日の時間 1.048 倍・5日後のヒープ +12.1MB が予算（1.02 倍・+5MB）をこえた。1日ごとの時間のばらつきが大きく（同じ版で 1593〜4327 ms）、3回では足りない見込み。
#     また O57ze7 の1回目（17:03:03〜）は、2.2c-2 の下しらべ（ci4k_ui6、17:03:39 まで）と重なった。
#   進め方：2.2a の P-1 の測りなおし（CI4E2_P1_DONE）が終わり、heavy.sh で動く試験が無いときに始め、O57ze7・O57zf1（legacy）・O57zf1（shadow のセーブ）の順を4回くり返す（各 browser_perf 3回、合わせて各12回）。
#   r109 は、この列の終わり（CI4H1_PERF2_DONE）を待つように待ち合わせを直した（out/r109/wait_go.sh の注）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4h1/c2; mkdir -p $H; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
ST=$S/out/r76/pq_state.json; STS=$S/out/ci4h1/b/pq_state_shadow.json; Z=$S/out/dot-npb.O57zf1.html; Z7=$S/out/dot-npb.O57ze7.html
busyq() { pgrep -f "^bash (\S*/)?heavy\.sh( |$)" > /dev/null; }
echo "==> wait $(date +%T)"; for i in $(seq 1 1440); do grep -q CI4E2_P1_DONE $S/out/ci4e2/ci4e2_p1.out 2>/dev/null && ! busyq && break; sleep 30; done
grep -q CI4E2_P1_DONE $S/out/ci4e2/ci4e2_p1.out || { echo "WAIT P-1 が終わらない"; echo "CI4H1_PERF2_DONE $(date +%T) (測らなかった)"; exit 1; }
node inputs_protect.js check > $H/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; echo "CI4H1_PERF2_DONE $(date +%T) (測らなかった)"; exit 1; }
busy() { busyq && echo 1 || echo 0; }
others() { pgrep -af "^node " | cut -c1-120 | head -3 | tr '\n' ';'; }
run() { local n=$1; shift; echo "==> $n $(date +%T) busy=$(busy) others=[$(others)]"; bash heavy.sh browser timeout 2400 "$@" > $H/$n.log 2>&1; echo "EXIT $n $?"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY' | cut -c1-200; }
for k in 1 2 3 4; do for B in O57ze7 O57zf1 O57zf1sh; do f=$Z; s=$ST; [ $B = O57ze7 ] && f=$Z7; [ $B = O57zf1sh ] && s=$STS; run perf2_${B}_$k node $K/browser_perf.js $f $s $H/perf2_${B}_$k.json 3; done; done
python3 -I - $H > $H/perf2_cmp.txt 2>&1 <<'P'
import json,sys,statistics as st,os
H=sys.argv[1]; B=['O57ze7','O57zf1','O57zf1sh']; S={b:[] for b in B}; D={b:[] for b in B}
for b in B:
  for k in (1,2,3,4):
    f=f'{H}/perf2_{b}_{k}.json'
    if not os.path.exists(f): print('MISSING',f); continue
    j=json.load(open(f)); S[b].append(j['summary'])
    for r in j.get('runs',[]):
      if isinstance(r,dict) and isinstance(r.get('dayMs'),list): D[b]+=r['dayMs']
K=['bootReadyMs','loadStateMs','saveMs','dayMs','frameMedianMs','heapAfterDaysMB','listenersAfterDays']
for k in K: print(k,'4回の値',{b:[s[k] for s in S[b]] for b in B})
med={b:{k:st.median([s[k] for s in S[b]]) for k in K} for b in B if S[b]}
for k in K: print(k,'4回の中央',{b:med[b][k] for b in med},'legacy/ze7',round(med['O57zf1'][k]/med['O57ze7'][k],3) if med['O57ze7'][k] else None,'shadow/legacy',round(med['O57zf1sh'][k]/med['O57zf1'][k],3) if med['O57zf1'][k] else None)
print('1日の時間（全部の日をまとめた中央）',{b:(len(D[b]),st.median(D[b]) if D[b] else None) for b in B})
if D['O57ze7'] and D['O57zf1']: print('  legacy/ze7',round(st.median(D['O57zf1'])/st.median(D['O57ze7']),3),'shadow/legacy',round(st.median(D['O57zf1sh'])/st.median(D['O57zf1']),3))
L=med['O57zf1'];Z=med['O57ze7'];Sh=med['O57zf1sh']
ok_l = L['bootReadyMs']<=Z['bootReadyMs']*1.05 and L['loadStateMs']<=Z['loadStateMs']*1.05 and L['saveMs']<=Z['saveMs']*1.05 and L['dayMs']<=Z['dayMs']*1.02 and L['frameMedianMs']<=Z['frameMedianMs']*1.10 and L['heapAfterDaysMB']<=Z['heapAfterDaysMB']+5
print('参考：4回の中央を同じ予算に当てると legacy','PASS' if ok_l else 'FAIL','・shadow の1フレームの間隔','PASS' if Sh['frameMedianMs']<=L['frameMedianMs']*1.10 else 'FAIL','（A-T9 の判定は列 c のまま）')
for k in (1,2,3,4):
  try:
    a={b:S[b][k-1] for b in B}; print('回',k,'legacy/ze7 dayMs',round(a['O57zf1']['dayMs']/a['O57ze7']['dayMs'],3),'heap差',round(a['O57zf1']['heapAfterDaysMB']-a['O57ze7']['heapAfterDaysMB'],1))
  except Exception as e: print('回',k,'ERR',e)
P
cat $H/perf2_cmp.txt
echo "CI4H1_PERF2_DONE $(date +%T)"
