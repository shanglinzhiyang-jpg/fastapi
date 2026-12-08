#!/bin/bash
# CI4 本体B-1-3（O57zg5）：ブラウザの試験の列（性能を除く）。計画 deliveries/CI4/本体B/CI4_BODY_B13_PLAN.md §5 の B13-T8（表の照合と写真・state_hash・canvas_qa・型の名前）。
# 本体B-1-2 の b12t_b.sh の写しで、版の名前を変え、性能（B13-T9 のブラウザ）を静かな時間の列 b13_quiet.sh に分けた。前の版は O57zg3。
# O57zg3 の state_hash・canvas_qa は本体B-1-2 の列（out/ci4b12/t/b。同じ入力 pq_state・6日・同じ画面と幅）の出力を使う（無ければ回す）。
# 表の照合と写真は同じ道具 ci4_b1ui.js（版3）と、headless164 で作ったセーブ（mk_b1ui_saves.js、2004 巨人 種 21）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4b13/t/b; mkdir -p $H; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts; G=/home/user/fastapi/deliveries/CI4/本体A-2/道具/browser_perf_gc.js
TB=/home/user/fastapi/deliveries/CI4/本体B/道具; ST=$S/out/r76/pq_state.json; STS=$S/out/ci4h1/b/pq_state_shadow.json; P=$S/out/ci4b12/t/b; IN=$S/work/ci4b13/in164
G2=$S/out/dot-npb.O57zg3.html; G3=$S/out/dot-npb.O57zg5.html
trap 'echo "B13T_B_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
[ -f $STS ] || { echo "EXIT inputs FAIL（shadow のセーブが無い）"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local c=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh $c timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|"hash"|^ERR|NEW-A|NEW-B|^B1UI|_DONE' | cut -c1-260 | tail -4; }
# B13-T8：表の照合と写真（headless164 で作ったセーブ）
mkdir -p $IN; [ -f $IN/b1ui_shadow.json ] || run hl mk_saves 1800 node $TB/mk_b1ui_saves.js ../headless164 $IN
run browser b1ui_zg5 3600 node $TB/ci4_b1ui.js $G3 $IN/b1ui_shadow.json $IN/b1ui_legacy.json $H/b1ui_zg5.json $H/shots_zg5
# B13-T8：state_hash（6日、描く・描かない）
for d in 1 0; do run browser sh_O57zg5_d$d 2400 node state_hash.js $G3 $ST 6 $d
  if [ -f $P/sh_O57zg3_d$d.log ] && grep -q '"hash"' $P/sh_O57zg3_d$d.log; then cp $P/sh_O57zg3_d$d.log $H/; echo "REUSE sh_O57zg3_d$d（本体B-1-2 の列の出力）"; else run browser sh_O57zg3_d$d 2400 node state_hash.js $G2 $ST 6 $d; fi; done
# B13-T8：canvas_qa → qa_diff（report.json を渡す）
if [ -f $P/qa_O57zg3/report.json ]; then QA2=$P/qa_O57zg3; echo "REUSE qa_O57zg3（本体B-1-2 の列の出力）"; else run browser qa_O57zg3 3600 node $K/canvas_qa.js $G2 $ST $H/qa_O57zg3 --screens live,catcher,card --widths 390,360,320 --orient portrait --dpr 2; QA2=$H/qa_O57zg3; fi
run browser qa_O57zg5 3600 node $K/canvas_qa.js $G3 $ST $H/qa_O57zg5 --screens live,catcher,card --widths 390,360,320 --orient portrait --dpr 2
node $K/qa_diff.js $QA2/report.json $H/qa_O57zg5/report.json > $H/qa_diff.txt 2>&1; echo "EXIT qa_diff $?"; tail -3 $H/qa_diff.txt | cut -c1-260
