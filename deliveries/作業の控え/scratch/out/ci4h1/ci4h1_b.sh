#!/bin/bash
# CI4 本体 第A段（O57zf1）：ブラウザの列。計画 A-T4（state_hash：legacy を O57ze7 と、shadow を legacy と比べる・canvas_qa）・A5（プレーの設定の写真と題名・項目）・A-T11（real）。ci4g1_b.sh の写しから変えた。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4h1/b; mkdir -p $H; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; Z=$S/out/dot-npb.O57zf1.html; Z7=$S/out/dot-npb.O57ze7.html; G1=$S/out/ci4g1/b
node inputs_protect.js check > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
# shadow のセーブ：入力のセーブの写しに ci4Mode:'shadow' だけを足す（入力のファイルは書かない）
python3 -I -c "
import json,sys
j=json.load(open(sys.argv[1])); st=j['state'] if 'state' in j else j; st['npb']['ci4Mode']='shadow'; json.dump(j,open(sys.argv[2],'w'))
" $ST $H/pq_state_shadow.json; echo "EXIT mkshadow $?"; STS=$H/pq_state_shadow.json
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|SAME-ALL|DONE|ERR|^O57' | tail -2 | cut -c1-260; }
shc() { python3 -I -c "
import json,sys
def g(f):
    L=[l for l in open(f,encoding='utf-8',errors='replace') if l.startswith('{') and '\"hash\"' in l]
    j=json.loads(L[-1]); return (j['hash'],j['simRandPerDay'],j['uiRandPerDay'],len(j['errors']))
a=g(sys.argv[1]); b=g(sys.argv[2]); print(sys.argv[3], 'hash・試合の乱数・誤り', 'same' if a[0]==b[0] and a[1]==b[1] and a[3]==b[3] else 'DIFF', '画面の乱数', 'same' if a[2]==b[2] else 'DIFF', a, b)
" "$@"; }
for d in 1 0; do run browser sh_O57zf1_d$d 2400 node state_hash.js $Z $ST 6 $d; done
for d in 1 0; do run browser sh_O57zf1sh_d$d 2400 node state_hash.js $Z $STS 6 $d; done
{ for d in 1 0; do shc $G1/sh_O57ze7_d$d.log $H/sh_O57zf1_d$d.log "A-T4 legacy（O57ze7→O57zf1）d$d"; done; for d in 1 0; do shc $H/sh_O57zf1_d$d.log $H/sh_O57zf1sh_d$d.log "A-T4 shadow（O57zf1 legacy→shadow）d$d"; done; } | tee $H/sh_cmp.txt
run browser qa_O57zf1 3600 node $K/canvas_qa.js $Z $ST $H/qa_O57zf1 --screens live,catcher,card --widths 390,360,320 --orient portrait --dpr 2
node $K/qa_diff.js $G1/qa_O57ze7/report.json $H/qa_O57zf1/report.json > $H/qa_diff.log 2>&1; echo "EXIT qa_diff $?"; tail -3 $H/qa_diff.log
run browser ui_O57zf1 1800 node ci4_shUI.js $Z $ST $H/ui_O57zf1.json $H/shots legacy,shadow 390,320
run browser ui_O57ze7 1800 node ci4_shUI.js $Z7 $ST $H/ui_O57ze7.json $H/shots7 legacy 390,320
python3 -I -c "
import json,sys
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
A={(s['mode'],s['w']):s for s in a['shots']};B={(s['mode'],s['w']):s for s in b['shots']}
for k in sorted(A):
    if k[0]!='legacy': continue
    x=B.get(k); y=A[k]
    if not x: print('A5-G3',k,'O57ze7 の写真なし'); continue
    same_t=x['title']==y['title']; same_i=x['items']==y['items']; extra=(y['note'] or '')[len(x['note'] or ''):] if (y['note'] or '').startswith(x['note'] or '') else None
    print('A5-G3',k,'題名 same' if same_t else 'DIFF','項目 same' if same_i else 'DIFF','説明の文で足した所',repr(extra), 'PASS' if same_t and same_i and extra==chr(10)+'捕手の新しい評価（CI4）：legacy' else 'FAIL')
" $H/ui_O57zf1.json $H/ui_O57ze7.json > $H/ui_g3.txt 2>&1; echo "EXIT ui_g3 $?"; cat $H/ui_g3.txt
for i in $(seq 1 480); do grep -q CI4H1_A_DONE $S/out/ci4h1/ci4h1_a.out 2>/dev/null && break; sleep 30; done; [ -s $S/out/ci4h1/a/quick.json ] || echo "WAIT quick.json なし"
run browser real 3600 node $S/work/ci4b/ci4_real2.js $Z $SV $S/out/ci4h1/a/quick.json $H/real.json
python3 -I -c "
import json,sys
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
A={x['id']:x['st'] for x in a['checks']};B={x['id']:x['st'] for x in b['checks']}
d=[k for k in sorted(set(A)|set(B)) if A.get(k)!=B.get(k)]; print('O57ze7',a['summary'],'O57zf1',b['summary'],'合否がちがう',len(d),d)
" $G1/real.json $H/real.json > $H/real_cmp.txt 2>&1; echo "EXIT real_cmp $?"; cat $H/real_cmp.txt
echo "CI4H1_B_DONE $(date +%T)"
