#!/bin/bash
# r112 の続き（1回目）。2026-12-08 02:21（UTC）のコンテナの再起動で、run.sh の laneE の p7_c の途中で止まった。
# 再起動の前に終わったもの（各ログの最後が EXIT）：laneA〜laneD のすべて・p61.sh のすべて（p61_done.txt）・laneE の p7_a2・p7_e4・p7_b・p7_d。
# ここでは laneE の p7_c から後ろ（p7_c・bp2_api・s2_mode・s2_h1・s2_open・mode_restore）だけを、run.sh と同じ命令・同じ引数で回す。
# 止まった p7_c の途中の出力は消さずに *.restart1 に名前を変えて残す。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
cd $S/harness
H=../out/dot-npb.O57ze6.html HD=../headless152s O=$S/out/r112
echo "r112 resume1 $(date -u +%H:%M:%S)" >> $O/started.txt
t() { local name=$1 to=$2; shift 2; ( bash $S/harness/heavy.sh hl timeout $to "$@" > $O/$name.log 2>&1; echo EXIT $? >> $O/$name.log ); }
tb() { local name=$1 to=$2; shift 2; ( bash $S/harness/heavy.sh browser timeout $to "$@" > $O/$name.log 2>&1; echo EXIT $? >> $O/$name.log ); }
[ -f $O/p7_c.log ] && mv $O/p7_c.log $O/p7_c.restart1.log
[ -e $O/p7/c ] && mv $O/p7/c $O/p7/c.restart1
[ -f $O/p7/c.json ] && mv $O/p7/c.json $O/p7/c.restart1.json
t p7_c 5400 env BP_UNKNOWN=stop node p7_c.js $HD $O/p7/c $O/p7/c.json
t bp2_api 2400 env BP_UNKNOWN=stop node bp2_api.js $HD ../headless121 $O/bp2_api.json
t s2_mode 3600 node s2_mode.js $HD $S/work/s3/r112r_mode $O/s2_mode.json 41
t s2_h1 1800 node s2_h1.js $S/work/s3/r112r_h1 $O/s2_h1.json ../headless141,$HD
tb s2_open 3600 node s2_open.js ../out/dot-npb.O57w.html $H ../out/r98/p61/three/s0.browser.json ../work/trk/browser.json $O/s2_open.json
tb mode_restore 7200 node mode_restore.js $HD $H $S/work/s3/r112r_mr $O/mode_restore.json 41 after
echo R101-DONE > $O/done.txt
echo "r112 end $(date -u +%H:%M:%S)" >> $O/started.txt
