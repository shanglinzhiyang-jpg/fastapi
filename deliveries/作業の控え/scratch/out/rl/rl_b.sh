#!/bin/bash
# 直し版 RL1（O57zd1・headless152j）：ブラウザの列。書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。計画は work/rl/RL_PLAN.md（基準は試験の前に決めた）。
#   RL-2・RL-3・RL-7：rl_probe.js（ci4_reliefprobe.js の写しに写真・試合の最後まで・途中保存を足したもの）を O57zc9 と O57zd1 で。同じセーブ・同じ手順（場面 D の継投：シコースキー、3回から）。
#   RL-10：同じ道具の RL_SAVELOAD=1（継投のあと2段目で 1035 の一球の途中保存をして戻す）を両方の版で。
#   RL-5：canvas_qa（live・catcher・card、縦 390・360・320、dpr 2）と O57zc9（out/ci4/m/qa_O57zc9）との qa_diff。state_hash（6日、描く・描かない）を両方の版で。
#   RL-8：ci4_real（a の quick.json を待つ）と ci4_ui。重い試験は heavy.sh の先着順。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/rl/b; mkdir -p $H; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; SD=$S/out/ci4/k/c2d_state.json; Z=$S/out/dot-npb.O57zd1.html
node inputs_protect.js check > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -aE '^SUMMARY|SAME-ALL|DONE|ERR' $H/$n.log | tail -1 | cut -c1-200; }
for v in O57zc9 O57zd1; do mkdir -p $H/probe $H/saveload
  C2_SCENES=X C2_RELIEF=シコースキー,前田 C2_RINN=3 RL_SHOT=1 RL_TOEND=1 run browser probe_$v 2400 node rl_probe.js $S/out/dot-npb.$v.html $SD $H/probe $v with "" 390x844 1 200
  C2_SCENES=X C2_RELIEF=シコースキー,前田 C2_RINN=3 RL_SAVELOAD=1 run browser saveload_$v 1800 node rl_probe.js $S/out/dot-npb.$v.html $SD $H/saveload $v with "" 390x844 1 200; done
python3 -I $S/out/rl/rl_cmp.py $H/probe/O57zc9.json $H/probe/O57zd1.json $H/saveload/O57zc9.json $H/saveload/O57zd1.json > $H/rl_cmp.txt 2>&1; echo "EXIT rl_cmp $?"; tail -12 $H/rl_cmp.txt
run browser qa_O57zd1 3600 node $K/canvas_qa.js $Z $ST $H/qa_O57zd1 --screens live,catcher,card --widths 390,360,320 --orient portrait --dpr 2
node $K/qa_diff.js $S/out/ci4/m/qa_O57zc9/report.json $H/qa_O57zd1/report.json > $H/qa_diff.log 2>&1; echo "EXIT qa_diff $?"; tail -5 $H/qa_diff.log
for v in O57zc9 O57zd1; do for d in 1 0; do run browser sh_${v}_d$d 2400 node state_hash.js $S/out/dot-npb.$v.html $ST 6 $d; done; done
for d in 1 0; do python3 -I -c "
import json,sys
def g(f):
    L=[l for l in open(f,encoding='utf-8',errors='replace') if l.startswith('{') and '\"hash\"' in l]
    j=json.loads(L[-1]); return (j['hash'],j['simRandPerDay'],j['uiRandPerDay'],len(j['errors']))
a=g(sys.argv[1]); b=g(sys.argv[2]); print('state_hash d'+sys.argv[3], 'same' if a==b else 'DIFF', a, b)
" $H/sh_O57zc9_d$d.log $H/sh_O57zd1_d$d.log $d; done | tee $H/sh_cmp.txt
for i in $(seq 1 240); do [ -s $S/out/rl/a/quick.json ] && break; sleep 30; done; [ -s $S/out/rl/a/quick.json ] || echo "WAIT quick.json なし"
run browser real 3600 node ci4_real.js $Z $SV $S/out/rl/a/quick.json $H/real.json
run browser ui 7200 node ci4_ui.js $Z $SV $H/ui.json $H/shots
echo "RL_B_DONE $(date +%T)"
