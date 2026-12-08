#!/bin/bash
# CI4 第3段.2（O57zg2）：ブラウザの試験の列。計画 deliveries/CI4/第3段/CI4_S3_2_PLAN.md §2 の S32-T7・S32-T8・S32-T5・S32-T6（ブラウザ）。
# 前の版は O57zg1。O57zg1 の state_hash・canvas_qa は本体B-1 の列（out/ci4b1/t/b、同じ入力 pq_state・6日・同じ画面と幅）の出力を使う（無ければ回す）。
# 書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/s32/b; mkdir -p $H
D3=/home/user/fastapi/deliveries/CI4/第3段/道具; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts; B1=$S/out/ci4b1/t/b
ST=$S/out/r76/pq_state.json; IN=$S/work/s32/in; O=$S/out
Z4=$O/dot-npb.O57zf4.html; Z5=$O/dot-npb.O57zf5.html; G1=$O/dot-npb.O57zg1.html; G2=$O/dot-npb.O57zg2.html
trap 'echo "S32_B_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh browser timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^S32_|^SUMMARY|^ERR|NEW-A|NEW-B|^RUN|"hash"' | cut -c1-260 | tail -6; }
# S32-T7：時計の欄を探す（O57zf4・描く）→ 道具の確かめ（O57zf4 を2回、描く・描かない）→ (a) O57zf5 → (b) O57zg1・O57zg2
run clockprobe 5400 node $D3/s32_clockprobe.js $Z4 $ST $H/clockprobe.json 6 1
CP=$H/clockprobe.json
if python3 -I -c "import json,sys; sys.exit(0 if isinstance(json.load(open('$CP')).get('exclude'), list) else 1)" 2>/dev/null; then
  for d in 1 0; do for c in 1 2; do run t3_O57zf4_d${d}_c$c 2400 node $D3/s32_t3.js $Z4 $ST 6 $d --clk $CP --added 0; done; done
  for d in 1 0; do run t3_O57zf5_d$d 2400 node $D3/s32_t3.js $Z5 $ST 6 $d --clk $CP --added 0; done
  for d in 1 0; do for B in O57zg1 O57zg2; do run t3_${B}_d$d 2400 node $D3/s32_t3.js $O/dot-npb.$B.html $ST 6 $d --clk $CP --added 1; done; done
else echo "S32_T7_NOEXCL clockprobe の条件が成り立たない（exclude が無い）：S32-T7 は UNVERIFIED"; fi
# S32-T8：state_hash（6日、描く・描かない）と canvas_qa → qa_diff
for d in 1 0; do run sh_O57zg2_d$d 2400 node state_hash.js $G2 $ST 6 $d
  if [ -f $B1/sh_O57zg1_d$d.log ] && grep -q '"hash"' $B1/sh_O57zg1_d$d.log; then cp $B1/sh_O57zg1_d$d.log $H/; echo "REUSE sh_O57zg1_d$d（本体B-1 の列の出力）"; else run sh_O57zg1_d$d 2400 node state_hash.js $G1 $ST 6 $d; fi; done
if [ -f $B1/qa_O57zg1/report.json ]; then QA1=$B1/qa_O57zg1; echo "REUSE qa_O57zg1（本体B-1 の列の出力）"; else run qa_O57zg1 3600 node $K/canvas_qa.js $G1 $ST $H/qa_O57zg1 --screens live,catcher,card --widths 390,360,320 --orient portrait --dpr 2; QA1=$H/qa_O57zg1; fi
run qa_O57zg2 3600 node $K/canvas_qa.js $G2 $ST $H/qa_O57zg2 --screens live,catcher,card --widths 390,360,320 --orient portrait --dpr 2
node $K/qa_diff.js $QA1/report.json $H/qa_O57zg2/report.json > $H/qa_diff.txt 2>&1; echo "EXIT qa_diff $?"; tail -3 $H/qa_diff.txt | cut -c1-260
# S32-T5：足した値のあるシーズン終わりのセーブで3つの画面（セーブ作り s32_mksave.js が終わるのを待つ）
while pgrep -f 's32_mksave\.js' > /dev/null; do sleep 30; done
if [ -f $IN/s32_1y.json ]; then for B in O57zg2 O57zg1 O57zf4; do run ui_${B}_1y 2400 node $D3/s32_ui.js $O/dot-npb.$B.html $IN/s32_1y.json $H/ui_${B}_1y.json; done
else echo "S32_T5_NOSAVE 1年分のセーブが無い：S32-T5 は UNVERIFIED"; fi
# S32-T6 の観察：2年分のセーブ（作れたときだけ）
if [ -f $IN/s32_2y.json ]; then for B in O57zg2 O57zg1; do run ui_${B}_2y 2400 node $D3/s32_ui.js $O/dot-npb.$B.html $IN/s32_2y.json $H/ui_${B}_2y.json; done
else echo "S32_T6_NO2Y 2年分のセーブが無い：2年分の観察は未確認"; fi
# S32-T6（ブラウザ）：browser_perf（3回）を O57zg1・O57zg2・O57zg1 の2つ目（同じ版どうし）で6周、周ごとに順を1つずらす
L=(zg1 zg2 zg1b)
f_of() { case $1 in zg2) echo $G2;; *) echo $G1;; esac; }
for k in 1 2 3 4 5 6; do for j in 0 1 2; do B=${L[$(( (j + k - 1) % 3 ))]}; run perf_${B}_$k 2400 node $K/browser_perf.js $(f_of $B) $ST $H/perf_${B}_$k.json 3; done; done
