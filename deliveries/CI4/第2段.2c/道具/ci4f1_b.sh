#!/bin/bash
# CI4 第2段.2c-1（O57ze6）：ブラウザの列。計画 H-T3・H-T11・H-T12（分析タブ）・H-T13（real）・H-T15。ci4e5_b.sh の写しから変えた。書いた時刻はファイルの保存の時刻を見ること。
#   H-T3：state_hash（6日、描く・描かない）を O57ze5（out/ci4e5/b）と比べる（画面の乱数の数は比べない）。canvas_qa を O57ze6 で回し、O57ze5（out/ci4e5/b/qa_O57ze5）と qa_diff。
#   H-T11・H-T12：ci4f_ui5.js を O57ze5 と O57ze6 で（pq_state から自分の試合を2日進めた状態。2.2a の E-T8 と同じ）。
#   H-T13：ci4_real2 を O57ze6 で回し（152s の quick.json）、O57ze5 の結果（out/ci4e5/b/real.json）と合否を比べる。
#   H-T15：ci4f_perf.js（球跡タブのパネルを描く時間）を O57ze5・O57ze6 の順に交互に3回ずつ。ほかの重い試験が動いていたかを書く。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4f1/b; mkdir -p $H; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; Z=$S/out/dot-npb.O57ze6.html; Z5=$S/out/dot-npb.O57ze5.html; E5=$S/out/ci4e5/b
node inputs_protect.js check > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|SAME-ALL|DONE|ERR|^O57|TRK' | tail -2 | cut -c1-260; }
busy() { pgrep -f "^bash (\S*/)?heavy\.sh( |$)" > /dev/null && echo 1 || echo 0; }
for d in 1 0; do run browser sh_O57ze6_d$d 2400 node state_hash.js $Z $ST 6 $d; done
for d in 1 0; do python3 -I -c "
import json,sys
def g(f):
    L=[l for l in open(f,encoding='utf-8',errors='replace') if l.startswith('{') and '\"hash\"' in l]
    j=json.loads(L[-1]); return (j['hash'],j['simRandPerDay'],j['uiRandPerDay'],len(j['errors']))
a=g(sys.argv[1]); b=g(sys.argv[2]); print('state_hash d'+sys.argv[3], 'hash・試合の乱数・誤り', 'same' if a[0]==b[0] and a[1]==b[1] and a[3]==b[3] else 'DIFF', '画面の乱数', 'same' if a[2]==b[2] else 'DIFF', a, b)
" $E5/sh_O57ze5_d$d.log $H/sh_O57ze6_d$d.log $d; done | tee $H/sh_cmp.txt
run browser qa_O57ze6 3600 node $K/canvas_qa.js $Z $ST $H/qa_O57ze6 --screens live,catcher,card --widths 390,360,320 --orient portrait --dpr 2
node $K/qa_diff.js $E5/qa_O57ze5/report.json $H/qa_O57ze6/report.json > $H/qa_diff.log 2>&1; echo "EXIT qa_diff $?"; tail -5 $H/qa_diff.log
for B in O57ze5 O57ze6; do CI4_DAYS=2 run browser ui5_$B 3600 node $S/work/ci4f/ci4f_ui5.js $S/out/dot-npb.$B.html $ST $H/ui5_$B.json $H/shots_ui5_$B; done
for i in $(seq 1 240); do [ -s $S/out/ci4f1/a/quick.json ] && break; sleep 30; done; [ -s $S/out/ci4f1/a/quick.json ] || echo "WAIT quick.json なし"
run browser real 3600 node $S/work/ci4b/ci4_real2.js $Z $SV $S/out/ci4f1/a/quick.json $H/real.json
python3 -I -c "
import json,sys
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
A={x['id']:x['st'] for x in a['checks']};B={x['id']:x['st'] for x in b['checks']}
d=[k for k in sorted(set(A)|set(B)) if A.get(k)!=B.get(k)]; print('O57ze5',a['summary'],'O57ze6',b['summary'],'合否がちがう',len(d),d)
" $E5/real.json $H/real.json > $H/real_cmp.txt 2>&1; echo "EXIT real_cmp $?"; cat $H/real_cmp.txt
for k in 1 2 3; do for B in O57ze5 O57ze6; do b0=$(busy); run browser perf_${B}_$k 2400 node $S/work/ci4f/ci4f_perf.js $S/out/dot-npb.$B.html $ST $H/perf_${B}_$k $B with "" 390x844 2 400; echo "busy_before_${B}_$k $b0"; done; done
echo "CI4F1_B_DONE $(date +%T)"
