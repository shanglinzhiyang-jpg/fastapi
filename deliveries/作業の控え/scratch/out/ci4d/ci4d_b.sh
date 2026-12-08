#!/bin/bash
# CI4 第1段.3（O57zd4・headless152m）：ブラウザの列。計画 work/ci4d/CI4_S1_3_PLAN.md の C-T4〜C-T8。書いた時刻はファイルの保存の時刻を見ること。
#   写真の道具は work/ci4d/*_txt.js（元の道具の写しに、写真の前に球跡タブに描いた文字を *_txt.json に書き出す行を足しただけ。work/ci4d/txthook.py）。
#   場面 A・B・C（縦 390・320・360）、D（縦 390・320）、F・G（縦 390・320）を O57zd4 で撮る。比べる O57zd3 の写真は out/ci4c/b（同じセーブ・同じ手順。元の道具）。
#   C-T8 の前の数え（O57zd3 の折り返し）のため、場面 D だけ O57zd3 でも文字を書き出す（写真は out/ci4c/b のものを使う）。
#   C-T4：canvas_qa を O57zd4 で回し、O57zd3（out/ci4c/b/qa_O57zd3）と qa_diff。state_hash（6日、描く・描かない）を O57zd3（out/ci4c/b）と比べる。ci4_real2・ci4_ui。
#   重い試験は heavy.sh の先着順。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4d/b; mkdir -p $H; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts; W=$S/work/ci4d
SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; SD=$S/out/ci4/k/c2d_state.json; Z=$S/out/dot-npb.O57zd4.html
node inputs_protect.js check > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|SAME-ALL|DONE|ERR|^O57' | tail -2 | cut -c1-260; }
mkdir -p $H/c2shot2 $H/c2shot2_360 $H/c2shotD $H/c2shotF; for d in c2shot2 c2shot2_360 c2shotD c2shotF; do cp $S/out/ci4c/b/$d/O57zd3* $H/$d/; done
run browser c2shot2_O57zd4 4800 node $W/ci4_c2shot2_txt.js $Z $ST $H/c2shot2 O57zd4 with "" 390x844,320x640 2 400
run browser c2shot360_O57zd4 4800 node $W/ci4_c2shot2_txt.js $Z $ST $H/c2shot2_360 O57zd4 with "" 360x780 2 400
C2_SCENES=D C2_RELIEF=シコースキー,前田 C2_RINN=3 run browser c2shotD_O57zd4 3600 node $W/ci4_c2shotR_txt.js $Z $SD $H/c2shotD O57zd4 with "" 390x844,320x640 2 400
run browser c2shotF_O57zd4 4800 node $W/ci4_c2shotF_txt.js $Z $ST $H/c2shotF O57zd4 with "" 390x844,320x640 2 400
mkdir -p $H/txtD_zd3; C2_SCENES=D C2_RELIEF=シコースキー,前田 C2_RINN=3 run browser c2shotD_txt_O57zd3 3600 node $W/ci4_c2shotR_txt.js $S/out/dot-npb.O57zd3.html $SD $H/txtD_zd3 O57zd3 with "" 390x844,320x640 2 400
run browser qa_O57zd4 3600 node $K/canvas_qa.js $Z $ST $H/qa_O57zd4 --screens live,catcher,card --widths 390,360,320 --orient portrait --dpr 2
node $K/qa_diff.js $S/out/ci4c/b/qa_O57zd3/report.json $H/qa_O57zd4/report.json > $H/qa_diff.log 2>&1; echo "EXIT qa_diff $?"; tail -5 $H/qa_diff.log
for d in 1 0; do run browser sh_O57zd4_d$d 2400 node state_hash.js $Z $ST 6 $d; done
for d in 1 0; do python3 -I -c "
import json,sys
def g(f):
    L=[l for l in open(f,encoding='utf-8',errors='replace') if l.startswith('{') and '\"hash\"' in l]
    j=json.loads(L[-1]); return (j['hash'],j['simRandPerDay'],j['uiRandPerDay'],len(j['errors']))
a=g(sys.argv[1]); b=g(sys.argv[2]); print('state_hash d'+sys.argv[3], 'hash・試合の乱数・誤り', 'same' if a[0]==b[0] and a[1]==b[1] and a[3]==b[3] else 'DIFF', '画面の乱数', 'same' if a[2]==b[2] else 'DIFF', a, b)
" $S/out/ci4c/b/sh_O57zd3_d$d.log $H/sh_O57zd4_d$d.log $d; done | tee $H/sh_cmp.txt
for i in $(seq 1 240); do [ -s $S/out/ci4d/a/quick.json ] && break; sleep 30; done; [ -s $S/out/ci4d/a/quick.json ] || echo "WAIT quick.json なし"
run browser real 3600 node $S/work/ci4b/ci4_real2.js $Z $SV $S/out/ci4d/a/quick.json $H/real.json
run browser ui 7200 node ci4_ui.js $Z $SV $H/ui.json $H/shots
echo "CI4D_B_DONE $(date +%T)"
