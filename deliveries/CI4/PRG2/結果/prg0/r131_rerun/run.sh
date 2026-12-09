#!/bin/bash
# r131 の新しい不合格 BP4-UI6・DBUI-03 の診断（判定には使わない。P14 は基準どおり不合格のまま）。
# 同じ版 O57zh2a・同じ道具・同じ引数で、2 つの試験を 3 回ずつ回しなおし、合否と値がどれだけ回ごとに変わるかを見る。出力は r131 とは別の場所（r131 は変えない）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
cd $S/harness
H=../out/dot-npb.O57zh2a.html O=$S/out/r131_rerun
echo "start $(date -u +%H:%M:%S)" > $O/started.txt
for i in 1 2 3; do
  bash $S/harness/heavy.sh browser timeout 2000 node bp4_ui.js $H $O/bp4_ui_$i.json $O/bp4_ui_tx_error_$i.png > $O/bp4_ui_$i.log 2>&1; echo EXIT $? >> $O/bp4_ui_$i.log
  mkdir -p $O/dblshots_$i; bash $S/harness/heavy.sh browser timeout 2000 node dbl_ui.js $H ../out/dot-npb.O56f.html $O/dbl_ui_$i.json $O/dblshots_$i > $O/dbl_ui_$i.log 2>&1; echo EXIT $? >> $O/dbl_ui_$i.log
done
echo "end $(date -u +%H:%M:%S)" >> $O/started.txt
