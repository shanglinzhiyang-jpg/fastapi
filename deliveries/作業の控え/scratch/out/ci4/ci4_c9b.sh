#!/bin/bash
# 2026-12-07 07:22 O57zc9・headless152i（O57z4＋CI4）。CI4 第1段の直し版（第1段.1）：U-2 の見なおし2回目の指摘①②⑧だけを直した（説明は ci4_c9a.sh）。結果は out/ci4/m。
# この列（ブラウザ）：U-1・P-1（ci4_ui.js、分析タブの5つの欄の写真）、球跡タブの写真（ci4_c2shot2.js、場面 A・B・C、縦 390・320 と 360）、
#   canvas_qa（live・catcher・card、縦 390・360・320、dpr 2）と O57zc8 との差（qa_diff）、C1〜C6 の本物の記録（ci4_real.js）、K-2、K-6 の eq10。
#   道具・セーブ・引数は O57zc8 の ci4_c8ui.sh・ci4_c8b.sh・ci4_c8e.sh と同じ（版の名前と結果の場所だけ置きかえた）。
#   写真の比べる相手は O57zc8（out/ci4/k/c2shot2・c2shot2_360、同じセーブ・同じ場面の選び方）。基準は計画のまま。優先なし（先着順）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; K8=$S/out/ci4/k; H=$S/out/ci4/m; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts; SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; Z=$S/out/dot-npb.O57zc9.html
mkdir -p $H
node inputs_protect.js check > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -aE '^SUMMARY|SAME-ALL' $H/$n.log | tail -1; }
run browser c2shot2_O57zc9 4800 node ci4_c2shot2.js $Z $ST $H/c2shot2 O57zc9 with "" 390x844,320x640 2 400
run browser c2shot360_O57zc9 4800 node ci4_c2shot2.js $Z $ST $H/c2shot2_360 O57zc9 with "" 360x780 2 400
run browser ui 7200 node ci4_ui.js $Z $SV $H/ui.json $H/shots
run browser qa_O57zc9 3600 node $K/canvas_qa.js $Z $ST $H/qa_O57zc9 --screens live,catcher,card --widths 390,360,320 --orient portrait --dpr 2
node $K/qa_diff.js $K8/qa_O57zc8/report.json $H/qa_O57zc9/report.json > $H/qa_diff.log 2>&1; echo "EXIT qa_diff $?"; tail -5 $H/qa_diff.log
for i in $(seq 1 240); do [ -s $H/quick.json ] && break; sleep 30; done; [ -s $H/quick.json ] || echo "WAIT quick.json なし"
run browser real 3600 node ci4_real.js $Z $SV $H/quick.json $H/real.json
run browser k2 9000 node ci4_k2.js $Z ../out/dot-npb.O57z4.html ../out/r98/p61/three/s0.browser.json $H/k2.json 10 legacy,shadow,physics-v1 3
run browser k6_eq10 3000 node off_hl_equiv.js $Z $S/headless152i $S/work/eq44/start.json 10 $H/k6_eq10.json 7
echo "CI4_C9B_DONE $(date +%T)"
