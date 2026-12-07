#!/bin/bash
# CI4 第2段.2b-4（O57ze7）：ブラウザの列。計画 J-T3（state_hash・canvas_qa）と J-T10（real）。ci4f1_b.sh の写しから変えた。CI4F1_B_DONE を待つ。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4g1/b; mkdir -p $H; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; Z=$S/out/dot-npb.O57ze7.html; F1=$S/out/ci4f1/b
for i in $(seq 1 480); do grep -q CI4F1_B_DONE $S/out/ci4f1/ci4f1_b.out 2>/dev/null && break; sleep 30; done
grep -q CI4F1_B_DONE $S/out/ci4f1/ci4f1_b.out || { echo "WAIT_TIMEOUT ci4f1_b"; exit 1; }
node inputs_protect.js check > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|SAME-ALL|DONE|ERR|^O57' | tail -2 | cut -c1-260; }
for d in 1 0; do run browser sh_O57ze7_d$d 2400 node state_hash.js $Z $ST 6 $d; done
for d in 1 0; do python3 -I -c "
import json,sys
def g(f):
    L=[l for l in open(f,encoding='utf-8',errors='replace') if l.startswith('{') and '\"hash\"' in l]
    j=json.loads(L[-1]); return (j['hash'],j['simRandPerDay'],j['uiRandPerDay'],len(j['errors']))
a=g(sys.argv[1]); b=g(sys.argv[2]); print('state_hash d'+sys.argv[3], 'hash・試合の乱数・誤り', 'same' if a[0]==b[0] and a[1]==b[1] and a[3]==b[3] else 'DIFF', '画面の乱数', 'same' if a[2]==b[2] else 'DIFF', a, b)
" $F1/sh_O57ze6_d$d.log $H/sh_O57ze7_d$d.log $d; done | tee $H/sh_cmp.txt
run browser qa_O57ze7 3600 node $K/canvas_qa.js $Z $ST $H/qa_O57ze7 --screens live,catcher,card --widths 390,360,320 --orient portrait --dpr 2
node $K/qa_diff.js $F1/qa_O57ze6/report.json $H/qa_O57ze7/report.json > $H/qa_diff.log 2>&1; echo "EXIT qa_diff $?"; tail -5 $H/qa_diff.log
for i in $(seq 1 480); do [ -s $S/out/ci4g1/a/quick.json ] && break; sleep 30; done; [ -s $S/out/ci4g1/a/quick.json ] || echo "WAIT quick.json なし"
run browser real 3600 node $S/work/ci4b/ci4_real2.js $Z $SV $S/out/ci4g1/a/quick.json $H/real.json
python3 -I -c "
import json,sys
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
A={x['id']:x['st'] for x in a['checks']};B={x['id']:x['st'] for x in b['checks']}
d=[k for k in sorted(set(A)|set(B)) if A.get(k)!=B.get(k)]; print('O57ze6',a['summary'],'O57ze7',b['summary'],'合否がちがう',len(d),d)
" $F1/real.json $H/real.json > $H/real_cmp.txt 2>&1; echo "EXIT real_cmp $?"; cat $H/real_cmp.txt
echo "CI4G1_B_DONE $(date +%T)"
