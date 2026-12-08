#!/bin/bash
# r113 の DBUI-03（r112 まで PASS、r113 で FAIL）の調べ。判定は変えない。同じ道具 dbl_ui.js の live の段だけ（ONLY=live）を、O57ze7 で2回・O57ze6 で1回、heavy.sh を通して回す。
# 書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; D=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/out/r113/dbui03_rerun; cd $S/harness
for t in ze7_a ze6_a ze7_b; do v=O57${t%_*}; echo "==> $t $(date +%T) load=$(cut -d' ' -f1 /proc/loadavg)"
  ONLY=live bash heavy.sh browser node dbl_ui.js ../out/dot-npb.$v.html ../out/dot-npb.O56f.html $D/$t.json $D/shots_$t > $D/$t.log 2>&1; echo "EXIT $t $? end=$(date +%T) load=$(cut -d' ' -f1 /proc/loadavg)"
  grep -h "DBUI-03" $D/$t.log | cut -c1-12
done
echo DBUI03_RERUN_DONE $(date +%T)
