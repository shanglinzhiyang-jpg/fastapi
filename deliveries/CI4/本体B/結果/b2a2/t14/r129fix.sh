#!/bin/bash
# CI4 本体B-2a-2 計画 §4 D1：r129 でディスクの空きが 0 の時間にかかった5つの試験だけを、同じ版・同じ命令・同じ時間の上限で heavy.sh を通してやりなおす。
# 出力 out/r129fix。作業場所は新しい work/s3/r129f_*。r129 のファイルは変えない。この台本は out/r1NN/ に置かない（heavy.sh の一時停止の対象にしない。r129 は allow 済み）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
cd $S/harness
H=../out/dot-npb.O57zg9.html HD=../headless168 O=$S/out/r129fix
mkdir -p $O/p7
echo "r129fix start $(date -u +%H:%M:%S)" > $O/started.txt
while [ $(df --output=avail -k / | tail -1) -lt 1572864 ]; do echo "R129FIX_DISK_WAIT $(date +%T) $(df -h / | tail -1 | awk '{print $4}')" >> $O/started.txt; sleep 300; done
(cd $S/harness && node inputs_protect.js check) > $O/inputs_check.log 2>&1 || { echo "inputs check FAILED（inputs_check.log）" >> $O/started.txt; echo R129FIX_STOP; exit 1; }
t() { local name=$1 to=$2; shift 2; ( bash $S/harness/heavy.sh hl timeout $to "$@" > $O/$name.log 2>&1; echo EXIT $? >> $O/$name.log ); }
tb() { local name=$1 to=$2; shift 2; ( bash $S/harness/heavy.sh browser timeout $to "$@" > $O/$name.log 2>&1; echo EXIT $? >> $O/$name.log ); }
t p7_c 5400 env BP_UNKNOWN=stop node p7_c.js $HD $O/p7/c $O/p7/c.json
t bp2_api 2400 env BP_UNKNOWN=stop node bp2_api.js $HD ../headless121 $O/bp2_api.json
t s2_mode 3600 node s2_mode.js $HD $S/work/s3/r129f_mode $O/s2_mode.json 41
t s2_h1 1800 node s2_h1.js $S/work/s3/r129f_h1 $O/s2_h1.json ../headless141,$HD
tb mode_restore 7200 node mode_restore.js $HD $H $S/work/s3/r129f_mr $O/mode_restore.json 41 after
echo "r129fix end $(date -u +%H:%M:%S)" >> $O/started.txt
grep -l "ENOSPC\|no space left" $O/*.log >> $O/started.txt 2>/dev/null
echo "R129FIX_DONE $(date +%T)"
