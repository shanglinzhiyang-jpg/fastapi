#!/bin/bash
# CI4 第1段（ブラウザの列）：O57zc7（O57z4＋CI4、U-2 の指摘3点を直した版）で U-1・P-1（ci4_ui.js）、球跡タブの写真 版2（ci4_c2shot2.js、場面 A・B・C）、
# canvas_qa（live・catcher・card、縦 390・360・320、dpr 2。CI4 なしの側は同じ版 O57z4 の g/qa_O57z4 を使う）、C1〜C6 の本物の記録（ci4_real.js）、K-2、K-6 の eq10 を測りなおす（2026-12-07 06:02。O57zc5 の列は F3 の作りなおしのため 05:57 に止めた。O57zc6 は分析タブの検査だけで、表の左の列を直すため作りなおした）。
# 基準は計画のまま。優先なし（先着順）。U-2 の審査のやりなおしは、この列の写真で別の審査役に頼む。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; G=$S/out/ci4/g; H=$S/out/ci4/j; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts; SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; Z=$S/out/dot-npb.O57zc7.html
node inputs_protect.js check > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -aE '^SUMMARY|SAME-ALL' $H/$n.log | tail -1; }
run browser c2shot2_O57zc7 3000 node ci4_c2shot2.js $Z $ST $H/c2shot2 O57zc7 with
run browser c2shot2_O57z4 3000 node ci4_c2shot2.js $S/out/dot-npb.O57z4.html $ST $H/c2shot2 O57z4 without $H/c2shot2/O57zc7.json
run browser qa_O57zc7 3600 node $K/canvas_qa.js $Z $ST $H/qa_O57zc7 --screens live,catcher,card --widths 390,360,320 --orient portrait --dpr 2
node $K/qa_diff.js $G/qa_O57z4/report.json $H/qa_O57zc7/report.json > $H/qa_diff.log 2>&1; echo "EXIT qa_diff $?"; tail -5 $H/qa_diff.log
for i in $(seq 1 240); do [ -s $H/quick.json ] && break; sleep 30; done; [ -s $H/quick.json ] || echo "WAIT quick.json なし"
run browser real 3600 node ci4_real.js $Z $SV $H/quick.json $H/real.json
run browser k2 9000 node ci4_k2.js $Z ../out/dot-npb.O57z4.html ../out/r98/p61/three/s0.browser.json $H/k2.json 10 legacy,shadow,physics-v1 3
run browser k6_eq10 3000 node off_hl_equiv.js $Z $S/headless152g $S/work/eq44/start.json 10 $H/k6_eq10.json 7
echo "CI4_C5B_DONE $(date +%T)"
