#!/bin/bash
# 本体B-1-2 の作る前の確かめ：b12pre_lane.sh の続き（1回目）。2026-12-08 02:21（UTC）のコンテナの再起動で、最後の lg_2011F_101 の途中で止まった。
# 再起動の前に終わったもの：ident・cmp の4本（IDENT_CMP same:true が2つ）と lg_2004G_101（LG_OK）。ここでは lg_2011F_101 だけを同じ命令で回す。
# 出力は b12pre_lane.out に足す（印 B12PRE_DONE も同じ）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness
O=$S/out/ci4b12/pre; T=/home/user/fastapi/deliveries/CI4/本体B/道具/b12_pre.js
trap 'echo "B12PRE_DONE $(date +%T)"' EXIT
r() { local n=$1 cls=$2; shift 2; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout 3600 "$@" > $O/$n.log 2>&1; echo "EXIT $n $? end=$(date +%T)"; grep -aE '^(IDENT|LG|IDENT_CMP|ERR)' $O/$n.log | cut -c1-300 | tail -3; }
[ -f $O/lg_2011F_101.log ] && mv $O/lg_2011F_101.log $O/lg_2011F_101.restart1.log
r lg_2011F_101 hl node $T lg ../hl_b12k1 $O/lg_2011F_101.json --team F --year 2011 --seed 101
