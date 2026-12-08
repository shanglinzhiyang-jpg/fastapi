#!/bin/bash
# CI4 第2段.1（O57ze1・headless152n）：ブラウザの列。計画 work/ci4e/CI4_S2_PLAN.md の D-T3・D-T9。書いた時刻はファイルの保存の時刻を見ること。
#   D-T3：canvas_qa を O57ze1 で回し、O57zd4（out/ci4d/b/qa_O57zd4）と qa_diff。state_hash（6日、描く・描かない）を O57zd4（out/ci4d/b）と比べる。
#   D-T9：ci4_ui2.js（ci4_ui.js の写し＋D-T9）を、自分の球団の試合を2日進めて回す。O57zd4 の写真は out/ci4d/b/shots（ci4_ui.js）。
#   ci4_real2（ヘッドレスとブラウザの読む命令の一致）。重い試験は heavy.sh の先着順。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4e/b; mkdir -p $H; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; Z=$S/out/dot-npb.O57ze1.html
node inputs_protect.js check > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|SAME-ALL|DONE|ERR|^O57' | tail -2 | cut -c1-260; }
CI4_DAYS=2 run browser ui2 7200 node ci4_ui2.js $Z $SV $H/ui2.json $H/shots2
grep -aE "^(PASS|FAIL|INFO) " $H/ui2.log | cut -c1-12
for i in $(seq 1 240); do [ -s $S/out/ci4d/b/qa_O57zd4/report.json ] && break; sleep 30; done
run browser qa_O57ze1 3600 node $K/canvas_qa.js $Z $ST $H/qa_O57ze1 --screens live,catcher,card --widths 390,360,320 --orient portrait --dpr 2
node $K/qa_diff.js $S/out/ci4d/b/qa_O57zd4/report.json $H/qa_O57ze1/report.json > $H/qa_diff.log 2>&1; echo "EXIT qa_diff $?"; tail -5 $H/qa_diff.log
for d in 1 0; do run browser sh_O57ze1_d$d 2400 node state_hash.js $Z $ST 6 $d; done
for d in 1 0; do python3 -I -c "
import json,sys
def g(f):
    L=[l for l in open(f,encoding='utf-8',errors='replace') if l.startswith('{') and '\"hash\"' in l]
    j=json.loads(L[-1]); return (j['hash'],j['simRandPerDay'],j['uiRandPerDay'],len(j['errors']))
a=g(sys.argv[1]); b=g(sys.argv[2]); print('state_hash d'+sys.argv[3], 'hash・試合の乱数・誤り', 'same' if a[0]==b[0] and a[1]==b[1] and a[3]==b[3] else 'DIFF', '画面の乱数', 'same' if a[2]==b[2] else 'DIFF', a, b)
" $S/out/ci4d/b/sh_O57zd4_d$d.log $H/sh_O57ze1_d$d.log $d; done | tee $H/sh_cmp.txt
for i in $(seq 1 240); do [ -s $S/out/ci4e/a/quick.json ] && break; sleep 30; done; [ -s $S/out/ci4e/a/quick.json ] || echo "WAIT quick.json なし"
run browser real 3600 node $S/work/ci4b/ci4_real2.js $Z $SV $S/out/ci4e/a/quick.json $H/real.json
echo "CI4E_B_DONE $(date +%T)"
