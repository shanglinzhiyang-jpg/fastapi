#!/bin/bash
# r101（O57y）の P6.1 の追加試験（CE-003・033・035〜039 と、P6 の受入試験 BP-129〜144 のうちヘッドレス・ブラウザで確かめるもの）。run.sh の4本と同時に、5本目として走らせる
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
cd $S/harness; O=$S/out/r137; mkdir -p $O/p61
t() { local name=$1 to=$2; shift 2; ( bash $S/harness/heavy.sh hl timeout $to "$@" > $O/$name.log 2>&1; echo EXIT $? >> $O/$name.log ); }   # r101z：ヘッドレスの試験も heavy.sh を通す（2回目の OOM の教訓）
# 重い試験の同時実行の制限（harness/heavy.sh）：Chromium の試験は tb、大きなメモリのヘッドレスは tz
tb() { local name=$1 to=$2; shift 2; ( bash $S/harness/heavy.sh browser timeout $to "$@" > $O/$name.log 2>&1; echo EXIT $? >> $O/$name.log ); }
tz() { local name=$1 to=$2; shift 2; ( bash $S/harness/heavy.sh zh timeout $to "$@" > $O/$name.log 2>&1; echo EXIT $? >> $O/$name.log ); }
t p61_detsave 1800 node p61_detsave.js ../headless172e ../headless132 $O/p61/detsave
t p61_acc 3600 node bp7_acc.js ../headless172e ../headless132 ../work/bp7/fx/set_final.json $O/p61/acc
t p61_acc34 2400 node bp7_acc34.js ../headless172e $O/p61/acc34.json
t p61_elast 2400 node bp7_elast.js ../headless172e $O/p61/elast.json 102 12
tb p61_three 3600 node bp7_three.js ../headless172e ../out/dot-npb.O57zh4e.html $O/p61/three $O/p61/three.json
tz p61_years 7200 node --expose-gc --max-old-space-size=7000 bp7_years.js ../headless172e $O/p61/years $O/p61/years.json 3 61
echo P61-DONE > $O/p61_done.txt
