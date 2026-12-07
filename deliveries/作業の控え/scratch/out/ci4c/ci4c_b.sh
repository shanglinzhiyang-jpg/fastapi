#!/bin/bash
# 2026-12-07 O57zd3 の写し（ci4b_*.sh から版の名前・結果の場所 out/ci4c・モジュールの場所 mods_d3 だけを変えた）。O57zd2 の試験の途中で、B-8(a) の折り返しの続きを足した版（計画の §4）。書いた時刻はファイルの保存の時刻を見ること。
# CI4 第1段.2（O57zd3・headless152l）：ブラウザの列。書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。計画は work/ci4b/CI4B_PLAN.md（基準は試験の前に決めた）。
#   B-T5：canvas_qa（live・catcher・card、縦 390・360・320、dpr 2）と O57zd1（out/rl/b/qa_O57zd1）との qa_diff。state_hash（6日、描く・描かない）を O57zd3 で（O57zd1 は out/rl/b と out/rl/d の3回ずつ）。
#   B-T6：ci4_real（a の quick.json を待つ）と ci4_ui。RL1 の O57zd1 の結果（out/rl/b/real.log・ui.log）と合否を比べる。
#   ci4_real は写しの work/ci4b/ci4_real2.js を使う（C6 の手動・作戦の数えなおしを、計画の B-2(b) の新しい決まりに合わせた1行だけがちがう。元の道具は変えない）。
#   B-T7：写真。場面 A・B・C（ci4_c2shot2.js、pq_state、縦 390・320 と 360）と場面 D（ci4_c2shotR.js、2004年 巨人のセーブ、継投 シコースキー）を、O57zd1（前）と O57zd3（後）で同じセーブ・同じ手順で。
#   重い試験は heavy.sh の先着順。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4c/b; mkdir -p $H; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; SD=$S/out/ci4/k/c2d_state.json; Z=$S/out/dot-npb.O57zd3.html
node inputs_protect.js check > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|SAME-ALL|DONE|ERR|^O57' | tail -2 | cut -c1-200; }
# 前の版 O57zd1 の写真は、O57zd2 の試験（out/ci4b/b）で同じ道具・同じセーブ・同じ手順で撮ったものを写して使う（同じ版なので撮りなおさない）
mkdir -p $H/c2shot2; cp $S/out/ci4b/b/c2shot2/O57zd1* $H/c2shot2/
mkdir -p $H/c2shot2_360; cp $S/out/ci4b/b/c2shot2_360/O57zd1* $H/c2shot2_360/
mkdir -p $H/c2shotD; cp $S/out/ci4b/b/c2shotD/O57zd1* $H/c2shotD/
for v in O57zd3; do
  run browser c2shot2_$v 4800 node ci4_c2shot2.js $S/out/dot-npb.$v.html $ST $H/c2shot2 $v with "" 390x844,320x640 2 400
  run browser c2shot360_$v 4800 node ci4_c2shot2.js $S/out/dot-npb.$v.html $ST $H/c2shot2_360 $v with "" 360x780 2 400
  C2_SCENES=D C2_RELIEF=シコースキー,前田 C2_RINN=3 run browser c2shotD_$v 3600 node ci4_c2shotR.js $S/out/dot-npb.$v.html $SD $H/c2shotD $v with "" 390x844,320x640 2 400; done
run browser qa_O57zd3 3600 node $K/canvas_qa.js $Z $ST $H/qa_O57zd3 --screens live,catcher,card --widths 390,360,320 --orient portrait --dpr 2
node $K/qa_diff.js $S/out/rl/b/qa_O57zd1/report.json $H/qa_O57zd3/report.json > $H/qa_diff.log 2>&1; echo "EXIT qa_diff $?"; tail -5 $H/qa_diff.log
for d in 1 0; do run browser sh_O57zd3_d$d 2400 node state_hash.js $Z $ST 6 $d; done
for d in 1 0; do python3 -I -c "
import json,sys
def g(f):
    L=[l for l in open(f,encoding='utf-8',errors='replace') if l.startswith('{') and '\"hash\"' in l]
    j=json.loads(L[-1]); return (j['hash'],j['simRandPerDay'],j['uiRandPerDay'],len(j['errors']))
a=g(sys.argv[1]); b=g(sys.argv[2]); print('state_hash d'+sys.argv[3], 'hash・試合の乱数・誤り', 'same' if a[0]==b[0] and a[1]==b[1] and a[3]==b[3] else 'DIFF', '画面の乱数', 'same' if a[2]==b[2] else 'DIFF', a, b)
" $S/out/rl/b/sh_O57zd1_d$d.log $H/sh_O57zd3_d$d.log $d; done | tee $H/sh_cmp.txt
for i in $(seq 1 240); do [ -s $S/out/ci4c/a/quick.json ] && break; sleep 30; done; [ -s $S/out/ci4c/a/quick.json ] || echo "WAIT quick.json なし"
run browser real 3600 node $S/work/ci4b/ci4_real2.js $Z $SV $S/out/ci4c/a/quick.json $H/real.json
run browser ui 7200 node ci4_ui.js $Z $SV $H/ui.json $H/shots
echo "CI4C_B_DONE $(date +%T)"
