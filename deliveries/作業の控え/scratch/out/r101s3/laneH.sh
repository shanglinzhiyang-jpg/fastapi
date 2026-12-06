# 修正版 S3 の最終の試験（ヘッドレスの列）：O57y（c78ad8c193d48f2f）・headless143
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101s3
t() { n=$1; to=$2; shift 2; echo "==> $n $(date +%T)"; timeout $to "$@" > $O/$n.log 2>&1; echo "EXIT $n $?"; grep -E "^SUMMARY" $O/$n.log | tail -1; }
t s2_mode 3600 node s2_mode.js ../headless143 $S/work/s3/r101_mode $O/s2_mode.json 41
t s2_h1 1800 node s2_h1.js $S/work/s3/r101_h1 $O/s2_h1.json ../headless141,../headless143
for m in legacy shadow physics-v1; do t fhl_$m 5400 node s3_fault_hl.js ../headless143 ../headless142 $S/work/s3/r101_fhl_$m $O/fhl_$m.json $m 41; done
echo LANEH_DONE $(date +%T)
