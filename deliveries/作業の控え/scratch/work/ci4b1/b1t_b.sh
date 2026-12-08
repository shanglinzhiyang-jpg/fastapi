#!/bin/bash
# CI4 本体B-1（O57zg1）：ブラウザの試験の列。計画 deliveries/CI4/本体B/CI4_BODY_B_PLAN.md の B1-T8（state_hash・canvas_qa）と B1-T9（ブラウザ。本体A-4 の A4-T10b の測り方）。
# 前の版は O57zf9。O57zf9 の state_hash は修正51-2 の列の出力（同じ入力 pq_state・6日）を使う（無ければ回す）。書いた時刻はファイルの保存の時刻を見ること。
# B1-T9 のブラウザ：browser_perf.js（3回）を O57zf9・O57zg1 legacy・O57zg1 shadow・O57zf9 の2つ目（同じ版どうしの差＝測りの幅）の4つで6周、周ごとに順を1つずらす。
#   GC のあとのヒープは browser_perf_gc.js（本体A-2 の道具）を同じ4つで6周。shadow のセーブは本体A の列で作った pq_state_shadow を使う。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4b1/t/b; mkdir -p $H; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts; G=/home/user/fastapi/deliveries/CI4/本体A-2/道具/browser_perf_gc.js
ST=$S/out/r76/pq_state.json; STS=$S/out/ci4h1/b/pq_state_shadow.json; F=$S/out/f512/t
trap 'echo "B1T_B_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
[ -f $STS ] || { echo "EXIT inputs FAIL（shadow のセーブが無い）"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh browser timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|"hash"|^ERR|NEW-A|NEW-B' | cut -c1-260 | tail -4; }
# B1-T8：state_hash（6日、描く・描かない）
for d in 1 0; do run sh_O57zg1_d$d 2400 node state_hash.js $S/out/dot-npb.O57zg1.html $ST 6 $d; done
for d in 1 0; do if [ -f $F/sh_O57zf9_d$d.log ] && grep -q '"hash"' $F/sh_O57zf9_d$d.log; then cp $F/sh_O57zf9_d$d.log $H/; echo "REUSE sh_O57zf9_d$d（修正51-2 の列の出力）"; else run sh_O57zf9_d$d 2400 node state_hash.js $S/out/dot-npb.O57zf9.html $ST 6 $d; fi; done
# B1-T8：canvas_qa（両方の版）→ qa_diff
for B in O57zf9 O57zg1; do run qa_$B 3600 node $K/canvas_qa.js $S/out/dot-npb.$B.html $ST $H/qa_$B --screens live,catcher,card --widths 390,360,320 --orient portrait --dpr 2; done
node $K/qa_diff.js $H/qa_O57zf9 $H/qa_O57zg1 > $H/qa_diff.txt 2>&1; echo "EXIT qa_diff $?"; tail -3 $H/qa_diff.txt | cut -c1-260
# B1-T9（ブラウザ）
L=(zf9 zg1 zg1sh zf9b)
f_of() { case $1 in zf9|zf9b) echo $S/out/dot-npb.O57zf9.html;; *) echo $S/out/dot-npb.O57zg1.html;; esac; }
s_of() { case $1 in zg1sh) echo $STS;; *) echo $ST;; esac; }
for k in 1 2 3 4 5 6; do for j in 0 1 2 3; do B=${L[$(( (j + k - 1) % 4 ))]}; run perf_${B}_$k 2400 node $K/browser_perf.js $(f_of $B) $(s_of $B) $H/perf_${B}_$k.json 3; done; done
for k in 1 2 3 4 5 6; do for j in 0 1 2 3; do B=${L[$(( (j + k - 1) % 4 ))]}; run gc_${B}_$k 2400 node $G $(f_of $B) $(s_of $B) $H/gc_${B}_$k.json 3; done; done
