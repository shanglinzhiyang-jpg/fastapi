#!/bin/bash
# CI4 第3段.4（O57zg4・headless162）：ヘッドレスの列。計画 deliveries/CI4/第3段/CI4_S3_4_PLAN.md §2 の S34-T2・S34-T3・S34-T4・S34-T6（ヘッドレス）。
# s32_a.sh の写しで、版を 162／157 にした。157 の側（quick・fix2・memo・own2・shB）は第3段.2 の列（out/s32/a）の出力を使い、比べは judge_s34.py でする。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/s34/a; mkdir -p $H
D3=/home/user/fastapi/deliveries/CI4/第3段/道具; W4=$S/work/ci4a4; TA=/home/user/fastapi/deliveries/CI4/本体A/道具; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; Y2=$S/work/s32/in/s32_2y.json
trap 'echo "S34_A_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs_a.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local c=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh $c timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^(PASS|FAIL|UNVERIFIED|SAME-ALL|ERR|S34_|UNIT_)' | cut -c1-240 | tail -8; }
# S34-T2：単体の試験（軽い。heavy.sh を通さない）
for n in zg4:$S/work/s34/mods_O57zg4/tm_O53_99_zplog.js zg2:$S/work/s32/mods_O57zg2/tm_O53_99_zplog.js; do k=${n%%:*}; f=${n#*:}; echo "==> unit_$k $(date +%T)"; timeout 600 node $D3/unit_s34.js $f > $H/unit_$k.txt 2>&1; echo "EXIT unit_$k $? end=$(date +%T)"; grep -aE '^UNIT_|^FAIL' $H/unit_$k.txt | cut -c1-200 | tail -4; done
# S34-T4：キャッシュの大きさとメモリ
for V in 162 157; do run hl cache_$V 1800 node --expose-gc $D3/s34_cache.js ../headless$V $Y2 $H/cache_$V.json; done
# S34-T3：legacy・shadow で変わらない
run hl same_hl 5400 node $K/same_hl.js ../headless162 ../headless157
run hl quick_162 3600 node ci4_quick.js ../headless162 $SV $H/quick_162.json
run hl fix2_162 3600 node ci4_fix2.js ../headless162 $SV $H/fix2_162.json
run hl memo_162 3600 node ci4_memo.js ../headless162 $H/memo_162.json --save $SV
run hl own2_162 3600 node ci4_own2.js ../headless162 $H/own2_162.json --save $ST --games 2 --seed 31
run zh shB_162 7200 node --expose-gc $TA/ci4_shB.js ../headless162 $H/shB_162.json
# S34-T6（ヘッドレス）：perf_a4 を 157・162 の legacy・shadow で5周（周ごとに版の順を入れかえる）
for k in 1 2 3 4 5; do if [ $((k % 2)) = 1 ]; then VS="157 162"; else VS="162 157"; fi
  for M in legacy shadow; do for V in $VS; do run hl perf_${V}_${M}_$k 1800 node $W4/perf_a4.js ../headless$V $M $H/perf_${V}_${M}_$k.json; done; done; done
