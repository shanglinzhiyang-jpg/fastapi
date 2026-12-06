#!/bin/bash
# r101f の追加の列（2026-12-06 17:15）：計画との照合で足りなかった試験を最終版 headless146 で行う。
#  A-2x（s3_hl_a：無効な状態5種×4命令・applyDecision・物理の記録）＋D-4k（セーブが S2 の版と同じ）、E-3（s3_e3：時間）、D-1/D-2（d1_tags：1シーズンで飲みこまれたエラーの印）×3モード
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness
# 復旧後のやりなおし（2026-12-06 23時）：優先の旗は使わない（先着順）
F=$S/out/r101f; HD=../headless146
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $F/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -aE '^SUMMARY|SAME-ALL' $F/$n.log | tail -1; }
run hl s3_hl_a 3600 node s3_hl_a.js $HD ../headless142 $S/work/s3/f_hla $F/s3_hl_a.json 41
run hl s3_e3 5400 node s3_e3.js $HD ../headless142 $F/s3_e3.json 5 30 legacy,physics-v1
for m in legacy shadow physics-v1; do run hl d1_after_$m 5400 node d1_tags.js $HD $F/d1_after_$m.json $m 41; done
echo "LANE_FH3_DONE $(date +%T)"
