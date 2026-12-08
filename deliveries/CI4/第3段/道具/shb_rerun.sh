#!/bin/bash
# 第3段.2：shB_157 の回しなおし。1回目（s32_a.sh の中、01:48）は、メモリが足りなくなり止められた（OOM・EXIT 137。ほかの重い試験が 7 本動いていた）。
# 引数は s32_a.sh と同じ。heavy.sh の種類だけ hl（見積もり 4000 MiB）でなく zh（8600 MiB）にして、メモリの空きを先に取る（1回目のピークは約 6.8 GB）。
# s32_a.sh の列が終わってから始める。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/s32/a; TA=/home/user/fastapi/deliveries/CI4/本体A/道具
trap 'echo "SHB_RERUN_DONE $(date +%T)"' EXIT
while pgrep -f 's32_a\.sh' > /dev/null; do sleep 30; done
[ -f $H/shB_157.json ] && mv $H/shB_157.json $H/shB_157.oom1.json; mv $H/shB_157.log $H/shB_157.oom1.log 2>/dev/null
echo "==> shB_157 $(date +%T)"; bash heavy.sh zh timeout 7200 node --expose-gc $TA/ci4_shB.js ../headless157 $H/shB_157.json > $H/shB_157.log 2>&1; echo "EXIT shB_157 $? end=$(date +%T)"
grep -aE '^(PASS|FAIL|RUN|ERR|SUMMARY)' $H/shB_157.log | cut -c1-200 | tail -8
