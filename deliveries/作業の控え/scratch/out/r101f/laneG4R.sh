#!/bin/bash
# 2026-12-07 01:00：診断（判定なし）。review_br（O57z3、やりなおし 00:53）で G-4 が6つ不合格（legacy deliverMorning、shadow deliverMorning・playRoundR、physics-v1 の3つ）。
# どれも「取り消しは押す前と一致」だが「エラーを外して押しなおすと対照と同じ」が合わない（legacy・shadow は「セーブ全体」だけ、physics-v1 は「全選手」も）。
# 同じ版の s3_g4diag（23:26、shadow・legacy）では同じ場面で差が出なかったので、毎回同じでない差かを見る。physics-v1 を入れ、2回まわして、差の場所（resumePaths）を記録する。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; F=$S/out/r101f/attr
for i in 1 2; do
  echo "==> s3_g4rep$i $(date +%T)"; bash heavy.sh browser timeout 3000 node s3_g4diag.js ../out/dot-npb.O57y.html ../out/dot-npb.O57z3.html ../out/r98/p61/three/s0.browser.json $S/work/s3/g/hold.browser.json $F/s3_g4rep$i.json physics-v1,shadow,legacy > $F/s3_g4rep$i.log 2>&1; echo "EXIT s3_g4rep$i $?"
done; echo "LANE_G4R_DONE $(date +%T)"
