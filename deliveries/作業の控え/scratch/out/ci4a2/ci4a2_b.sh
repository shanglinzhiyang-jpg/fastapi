#!/bin/bash
# CI4 本体A-2（O57zf2）：ブラウザの列。計画 A2-T4（state_hash：legacy・shadow を O57zf1 と、shadow を legacy と比べる・canvas_qa）・A2-T8(f)・A2-T10（ci4_a2ui.js）・A5 の題名と項目（ci4_shUI.js を O57zf1 と比べる）・A2-T13（real）。ci4h1_b.sh の写しから変えた。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4a2/b; mkdir -p $H; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; STS=$S/out/ci4h1/b/pq_state_shadow.json; Z=$S/out/dot-npb.O57zf2.html; U=$S/out/ci4h1/b
node inputs_protect.js check > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|SAME-ALL|DONE|ERR|^O57|^(FAIL|UNVERIFIED) A2' | tail -3 | cut -c1-260; }
shc() { python3 -I -c "
import json,sys
def g(f):
    L=[l for l in open(f,encoding='utf-8',errors='replace') if l.startswith('{') and '\"hash\"' in l]
    j=json.loads(L[-1]); return (j['hash'],j['simRandPerDay'],j['uiRandPerDay'],len(j['errors']))
a=g(sys.argv[1]); b=g(sys.argv[2]); print(sys.argv[3], 'hash・試合の乱数・誤り', 'same' if a[0]==b[0] and a[1]==b[1] and a[3]==b[3] else 'DIFF', '画面の乱数', 'same' if a[2]==b[2] else 'DIFF', a, b)
" "$@"; }
for d in 1 0; do run browser sh_O57zf2_d$d 2400 node state_hash.js $Z $ST 6 $d; done
for d in 1 0; do run browser sh_O57zf2sh_d$d 2400 node state_hash.js $Z $STS 6 $d; done
{ for d in 1 0; do shc $U/sh_O57zf1_d$d.log $H/sh_O57zf2_d$d.log "A2-T4 legacy（O57zf1→O57zf2）d$d"; done; for d in 1 0; do shc $U/sh_O57zf1sh_d$d.log $H/sh_O57zf2sh_d$d.log "A2-T4 shadow（O57zf1→O57zf2）d$d"; done; for d in 1 0; do shc $H/sh_O57zf2_d$d.log $H/sh_O57zf2sh_d$d.log "A2-T4 shadow（O57zf2 legacy→shadow）d$d"; done; } | tee $H/sh_cmp.txt
run browser qa_O57zf2 3600 node $K/canvas_qa.js $Z $ST $H/qa_O57zf2 --screens live,catcher,card --widths 390,360,320 --orient portrait --dpr 2
node $K/qa_diff.js $U/qa_O57zf1/report.json $H/qa_O57zf2/report.json > $H/qa_diff.log 2>&1; echo "EXIT qa_diff $?"; tail -3 $H/qa_diff.log
run browser ui_O57zf2 1800 node ci4_shUI.js $Z $ST $H/ui_O57zf2.json $H/shots legacy,shadow 390,320
run browser a2ui 2400 node ../work/ci4a2/ci4_a2ui.js $Z $ST $H/ui2 $H/a2ui.json 390,320
python3 -I - $U/ui_O57zf1.json $H/ui_O57zf2.json $H/a2ui.json > $H/ui_cmp.txt 2>&1 <<'P'
import json,sys
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]));c=json.load(open(sys.argv[3]))
A={(s['mode'],s['w']):s for s in a['shots']};B={(s['mode'],s['w']):s for s in b['shots']}
for k in sorted(set(A)|set(B)):
    x=A.get(k);y=B.get(k)
    if not x or not y: print('A5',k,'写真なし'); continue
    ok=x['title']==y['title'] and x['items']==y['items'] and x['note']==y['note']
    print('A5 O57zf1→O57zf2',k,'題名・項目・右の値・説明の文','same' if ok else 'DIFF','PASS' if ok else 'FAIL')
for w in (390,320):
    d=c.get('data',{}).get('t10_%d'%w)
    x=A.get(('legacy',w))
    if not d or not x: print('A2-T10 プレーの設定',w,'記録なし FAIL'); continue
    o=d['opt']; ok=o.get('title')==x['title'] and o.get('items')==x['items'] and o.get('note')==x['note']
    print('A2-T10 legacy にもどしたあとの「プレーの設定」',w,'O57zf1 の legacy と 題名・項目・右の値・説明の文','same' if ok else 'DIFF','PASS' if ok else 'FAIL')
P
echo "EXIT ui_cmp $?"; cat $H/ui_cmp.txt
for i in $(seq 1 480); do grep -q CI4A2_A_DONE $S/out/ci4a2/ci4a2_a.out 2>/dev/null && break; sleep 30; done; [ -s $S/out/ci4a2/a/quick.json ] || echo "WAIT quick.json なし"
run browser real 3600 node $S/work/ci4b/ci4_real2.js $Z $SV $S/out/ci4a2/a/quick.json $H/real.json
python3 -I -c "
import json,sys
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
A={x['id']:x['st'] for x in a['checks']};B={x['id']:x['st'] for x in b['checks']}
d=[k for k in sorted(set(A)|set(B)) if A.get(k)!=B.get(k)]; print('O57zf1',a['summary'],'O57zf2',b['summary'],'合否がちがう',len(d),d)
" $U/real.json $H/real.json > $H/real_cmp.txt 2>&1; echo "EXIT real_cmp $?"; cat $H/real_cmp.txt
echo "CI4A2_B_DONE $(date +%T)"
