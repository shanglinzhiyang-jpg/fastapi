#!/bin/bash
# CI4 第3段.3：ブラウザの列（S33-T3・S33-T4、最後に S33-T5 の静かな時間 s33_quiet.sh）。計画 deliveries/CI4/第3段/CI4_S3_3_PLAN.md §3。
# s32_b.sh の写しから、S33 の道具に置きかえた。同じ入力（pq_state・6日・1年分と2年分のセーブ）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/s33/b; mkdir -p $H
D3=/home/user/fastapi/deliveries/CI4/第3段/道具
ST=$S/out/r76/pq_state.json; IN=$S/work/s32/in; O=$S/out
Z4=$O/dot-npb.O57zf4.html; Z5=$O/dot-npb.O57zf5.html
trap 'echo "S33_B_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
sha256sum $Z4 $Z5 $O/dot-npb.O57zg1.html $O/dot-npb.O57zg2.html $ST $IN/s32_1y.json $IN/s32_2y.json > $H/inputs_sha.txt
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh browser timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^S33_|^SUMMARY|^ERR|^RUN|"hash"' | cut -c1-260 | tail -6; }
# S33-T3：時計の欄の調べ（O57zf4・描く。保存を待つ版）→ 道具の確かめ（O57zf4 を2回）→ (a) O57zf5 → (b) O57zg1・O57zg2
run clockprobe 5400 node $D3/s33_clockprobe.js $Z4 $ST $H/clockprobe.json 6 1
CP=$H/clockprobe.json
if python3 -I -c "import json,sys; sys.exit(0 if isinstance(json.load(open('$CP')).get('exclude'), list) else 1)" 2>/dev/null; then
  for d in 1 0; do for c in 1 2; do run t3_O57zf4_d${d}_c$c 2400 node $D3/s33_t3.js $Z4 $ST 6 $d --clk $CP --added 0; done; done
  for d in 1 0; do run t3_O57zf5_d$d 2400 node $D3/s33_t3.js $Z5 $ST 6 $d --clk $CP --added 0; done
  for d in 1 0; do for B in O57zg1 O57zg2; do run t3_${B}_d$d 2400 node $D3/s33_t3.js $O/dot-npb.$B.html $ST 6 $d --clk $CP --added 1; done; done
else echo "S33_T3_NOEXCL clockprobe の条件が成り立たない（exclude が無い）：S33-T3 は UNVERIFIED"; fi
# S33-T4：足した値のあるシーズン終わりのセーブで3つの画面（1年分：zg2・zg1・zf4、2年分：zg2・zg1）
for B in O57zg2 O57zg1 O57zf4; do run ui_${B}_1y 2400 node $D3/s33_ui.js $O/dot-npb.$B.html $IN/s32_1y.json $H/ui_${B}_1y.json; done
for B in O57zg2 O57zg1; do run ui_${B}_2y 2400 node $D3/s33_ui.js $O/dot-npb.$B.html $IN/s32_2y.json $H/ui_${B}_2y.json; done
# S33-T5：静かな時間に browser_perf（と S33-T4 の観察 uiq）
echo "==> quiet $(date +%T)"; bash $D3/s33_quiet.sh > $H/quiet.out 2>&1; echo "EXIT quiet $? end=$(date +%T)"; grep -aE '^S33_QUIET|^EXIT' $H/quiet.out | tail -4
