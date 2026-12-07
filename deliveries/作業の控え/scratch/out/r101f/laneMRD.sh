#!/bin/bash
# 2026-12-07 02:10：診断（判定なし）。mode_restore（O57x：S2 の版）の M-3・M-4 の不合格4つは、どれも「物理の記録」だけがちがう（モード・包み・乱数の数は同じ）。
# 最終版 O57z3・headless146 で、物理の記録のどこがちがうかを mode_restore_bpdiag.js（mode_restore.js の写し＋深いパスの記録）で見る。M-5 は回さない（BPD_NO_M5=1）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; F=$S/out/r101f/attr
echo "==> mr_bpdiag $(date +%T)"; BPD_NO_M5=1 bash heavy.sh browser timeout 3600 node mode_restore_bpdiag.js ../headless146 ../out/dot-npb.O57z3.html $S/work/s3/mrd_O57z3 $F/mr_bpdiag.json 41 diag > $F/mr_bpdiag.log 2>&1; echo "EXIT mr_bpdiag $?"; echo "LANE_MRD_DONE $(date +%T)"
