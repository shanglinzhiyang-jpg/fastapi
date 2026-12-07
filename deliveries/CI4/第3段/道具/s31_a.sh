#!/bin/bash
# CI4 第3段.1（O57zf5・headless152y）：ヘッドレスの列。計画 CI4_S3_1_PLAN.md §2・§6.6。比べる相手は 2.2c-2（O57zf4・headless152x）。書いた時刻はファイルの保存の時刻を見ること。
#  S3-T4（3つのモード＝S3-T9(a)）・S3-T5・S3-T6・S3-T9(b)・same_hl（S3-T2(d)）・s31_t2 を 152x・152y・152x・152y（S3-T2(a)〜(c)・S3-T7・S3-T8）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/s31t/a; mkdir -p $H/tmp; W=$S/work/s31; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
trap 'echo "S31_A_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs_a.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh hl timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^(PASS|FAIL|UNVERIFIED|SAME-ALL|ERR|RUN|S31)' | cut -c1-220 | tail -14; }
run t4_legacy 2400 node $W/s31_t4.js ../headless152y $H/t4_legacy.json
run t4_shadow 2400 node $W/s31_t4.js ../headless152y $H/t4_shadow.json --ci4 shadow
run t4_phys 2400 node $W/s31_t4.js ../headless152y $H/t4_phys.json --phys physics-v1
run t5 2400 node $W/s31_t5.js ../headless152y ../headless152x $H/t5.json $H/tmp
run t6 2400 node $W/s31_t6.js ../headless152y ../headless152x $H/t6.json $H/tmp
run t9b 3600 node --expose-gc $W/s31_t9b.js ../headless152y $H/t9b.json
run same_hl 5400 node $K/same_hl.js ../headless152y ../headless152x
for k in 1 2; do for B in 152x 152y; do run t2_${B}_$k 3600 node --expose-gc $W/s31_t2.js ../headless$B $H/t2_${B}_$k.json; done; done
rm -rf $H/tmp
