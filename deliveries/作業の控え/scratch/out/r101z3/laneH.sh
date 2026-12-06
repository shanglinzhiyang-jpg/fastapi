#!/bin/bash
# 修正版 S3 版2（O57z・headless144）のヘッドレスの試験。すべて heavy.sh hl を通す
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101z3
t() { local n=$1 to=$2; shift 2; echo "==> $n $(date +%T)"; timeout $to bash heavy.sh hl "$@" > $O/$n.log 2>&1; echo "EXIT $n $?"; grep -E "^SUMMARY" $O/$n.log | tail -1; }
mkdir -p $S/work/s3/g
t holdbase 1200 node s3_holdbase.js ../headless144 $S/work/s3/g/hold.browser.json 41
for m in legacy shadow physics-v1; do t rhl_$m 5400 node s3_review_hl.js ../headless144 ../headless143 $S/work/s3/z_rhl_$m $O/rhl_$m.json $m 41; done
for m in legacy shadow physics-v1; do t fhl_$m 5400 node s3_fault_hl.js ../headless144 ../headless142 $S/work/s3/z_fhl_$m $O/fhl_$m.json $m 41; done
echo LANEH_DONE $(date +%T)
