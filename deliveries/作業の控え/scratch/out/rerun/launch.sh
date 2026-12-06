#!/bin/bash
# 復旧後の試験のやりなおし（2026-12-06 23時）。heavy.sh の先着順に入る順番どおりに、2秒ずつずらして起こす。優先の旗は使わない。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; L=$S/out/rerun/launch.log
go() { local f=$1 o=$2; echo "$(date +%T) start $f > $o" >> $L; setsid nohup bash $f > $o 2>&1 < /dev/null & sleep 2; }
# S3（最終版 O57z3）：受入試験・足した試験・全体の回帰／比べる相手の S2 の回帰（r100）
go $S/out/r101f/final.sh $S/out/r101f/final.out
go $S/out/r101f/laneFH3.sh $S/out/r101f/laneFH3.out
go $S/out/r101f/laneA3H.sh $S/out/r101f/laneA3H.out
go $S/out/r102/go.sh $S/out/r102/go.out
go $S/out/r100/go.sh $S/out/r100/go.out
# S3.1（O57z4）と補いの試験
go $S/out/s31/laneS31.sh $S/out/s31/laneS31.out
go $S/out/s31/laneSX.sh $S/out/s31/laneSX.out
# CI4 第1段（O57zc3）
go $S/out/ci4/ci4_final.sh $S/out/ci4/ci4_final.out
go $S/out/ci4/ci4_final2.sh $S/out/ci4/ci4_final2.out
go $S/out/ci4/memo2.sh $S/out/ci4/memo2.out
go $S/out/ci4/ci4_k6.sh $S/out/ci4/ci4_k6.out
# S1（O57w）：S1 の試験と全体の回帰（r99）
go $S/work/s1/s1all.sh $S/work/s1/s1all.out
go $S/out/r99/go.sh $S/out/r99/go.out
# S3 の原因の診断（判定なし）
for l in AT MR DX G4 E2 WK A1X B4 EQ; do go $S/out/r101f/lane$l.sh $S/out/r101f/lane$l.out; done
echo "$(date +%T) all launched" >> $L
