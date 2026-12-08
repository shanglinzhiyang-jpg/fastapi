#!/bin/bash
# CI4 第2段.2c-2 の下しらべ3：ci4k_ui6.js（種を1日ごとに入れなおす）を O57ze5・O57ze6・O57ze5・O57ze6 の順に（pq_state から自分の試合を2日進めた状態。2.2c-1 H-T11 と同じ入力）。
#   見ること：同じ版の2回で days と表ごとの cellHash が同じか（測り方が決まった中身になるか）、O57ze5 と O57ze6 で表の中身が同じか。そのうえで左の列の幅・余りを比べる。合否なし（2.2c-1 の H-T11 の判定は変えない）。
#   書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4k2; ST=$S/out/r76/pq_state.json
node inputs_protect.js check > $H/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local n=$1; shift; echo "==> $n $(date +%T)"; bash heavy.sh browser timeout 3600 "$@" > $H/$n.log 2>&1; echo "EXIT $n $?"; grep -av '^heavy.sh' $H/$n.log | tail -1 | cut -c1-200; }
for k in 1 2; do for B in O57ze5 O57ze6; do CI4_DAYS=2 run ui6_${B}_$k node $S/work/ci4k/ci4k_ui6.js $S/out/dot-npb.$B.html $ST $H/ui6_${B}_$k.json $H/shots_${B}_$k; done; done
python3 -I - $H > $H/cmp.txt 2>&1 <<'P'
import json,sys,os
H=sys.argv[1]; R={}
for B in ['O57ze5','O57ze6']:
  for k in (1,2):
    f=f'{H}/ui6_{B}_{k}.json'
    if os.path.exists(f): R[(B,k)]=json.load(open(f))['data']
def tabs(d,v): return {(t['id'],t['table']):t for t in d.get(v,{}).get('tables',[])}
for key,d in R.items(): print(key,'days',d.get('days'))
views=['390_all','390_ai','320_all','320_ai']
for a,b,lab in [(('O57ze5',1),('O57ze5',2),'同じ版 ze5'),(('O57ze6',1),('O57ze6',2),'同じ版 ze6'),(('O57ze5',1),('O57ze6',1),'ze5-ze6')]:
  if a not in R or b not in R: print(lab,'MISSING'); continue
  same=sum(1 for v in views for k,t in tabs(R[a],v).items() if tabs(R[b],v).get(k,{}).get('cellHash')==t['cellHash']); tot=sum(len(tabs(R[a],v)) for v in views)
  print(lab,'days same' if R[a].get('days')==R[b].get('days') else 'days DIFF','cellHash same',same,'/',tot)
for v in views:
  A=tabs(R.get(('O57ze5',1),{}),v); B=tabs(R.get(('O57ze6',1),{}),v)
  for k in A:
    t=A[k]; u=B.get(k,{})
    print(v,k,t.get('head'),'firstW',t['firstW'],'->',u.get('firstW'),'contentW',t['contentW'],'->',u.get('contentW'),'slack',t['slack'],'->',u.get('slack'),'minW',t['minW'],'short',t['short'],'split',t['split'],'->',u.get('split'),'font',t['minFont'],'->',u.get('minFont'),'hash', 'same' if t['cellHash']==u.get('cellHash') else 'DIFF')
P
cat $H/cmp.txt
echo "CI4K2_DONE $(date +%T)"
