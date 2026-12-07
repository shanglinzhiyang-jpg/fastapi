#!/bin/bash
# CI4 第2段.2b-3（O57ze5）：ブラウザの非干渉の列。計画 CI4_S2_2b3_PLAN.md の I-T3 と回帰 I-T10（ci4_real2）。ci4e4_b.sh の写しから変えた。書いた時刻はファイルの保存の時刻を見ること。
#   canvas_qa を O57ze5 で回し、O57ze4（out/ci4e4/b/qa_O57ze4）と qa_diff。state_hash（6日、描く・描かない）を O57ze4（out/ci4e4/b）と比べる（画面の乱数の数は比べない）。
#   2.2a の P-1 の測りなおし（ci4e2_p1）が測っているあいだは、次の重い試験を始めない。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4e5/b; mkdir -p $H; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; Z=$S/out/dot-npb.O57ze5.html
node inputs_protect.js check > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
p1gate() { local P=$S/out/ci4e2/ci4e2_p1.out; for i in $(seq 1 240); do if grep -q "==> ui" $P 2>/dev/null && ! grep -q CI4E2_P1_DONE $P 2>/dev/null; then sleep 30; else return; fi; done; }
run() { local cls=$1 n=$2 to=$3; shift 3; p1gate; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|SAME-ALL|DONE|ERR|^O57' | tail -2 | cut -c1-260; }
for d in 1 0; do run browser sh_O57ze5_d$d 2400 node state_hash.js $Z $ST 6 $d; done
for d in 1 0; do python3 -I -c "
import json,sys
def g(f):
    L=[l for l in open(f,encoding='utf-8',errors='replace') if l.startswith('{') and '\"hash\"' in l]
    j=json.loads(L[-1]); return (j['hash'],j['simRandPerDay'],j['uiRandPerDay'],len(j['errors']))
a=g(sys.argv[1]); b=g(sys.argv[2]); print('state_hash d'+sys.argv[3], 'hash・試合の乱数・誤り', 'same' if a[0]==b[0] and a[1]==b[1] and a[3]==b[3] else 'DIFF', '画面の乱数', 'same' if a[2]==b[2] else 'DIFF', a, b)
" $S/out/ci4e4/b/sh_O57ze4_d$d.log $H/sh_O57ze5_d$d.log $d; done | tee $H/sh_cmp.txt
run browser qa_O57ze5 3600 node $K/canvas_qa.js $Z $ST $H/qa_O57ze5 --screens live,catcher,card --widths 390,360,320 --orient portrait --dpr 2
node $K/qa_diff.js $S/out/ci4e4/b/qa_O57ze4/report.json $H/qa_O57ze5/report.json > $H/qa_diff.log 2>&1; echo "EXIT qa_diff $?"; tail -5 $H/qa_diff.log
for i in $(seq 1 240); do [ -s $S/out/ci4e5/a/quick.json ] && break; sleep 30; done; [ -s $S/out/ci4e5/a/quick.json ] || echo "WAIT quick.json なし"
run browser real 3600 node $S/work/ci4b/ci4_real2.js $Z $SV $S/out/ci4e5/a/quick.json $H/real.json
echo "CI4E5_B_DONE $(date +%T)"
