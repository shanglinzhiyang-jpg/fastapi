#!/bin/bash
# 第3段.2：shB_157 の回しなおし（2回目）。shb_rerun.sh（1回目の回しなおし）は 02:21:27 に始まった直後、02:21（UTC）のコンテナの再起動で止まった。
# 1回目（s32_a.sh の中、OOM）の出力 shB_157.oom1.json・shB_157.oom1.log は残す（さわらない）。止まった回しなおしの短いログは shB_157.restart1.log に名前を変えて残す。
# 引数・heavy.sh の種類（zh）は shb_rerun.sh と同じ。印は SHB_RERUN_DONE（見はりが読む）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/s32/a; TA=/home/user/fastapi/deliveries/CI4/本体A/道具
trap 'echo "SHB_RERUN_DONE $(date +%T)"' EXIT
[ -f $H/shB_157.log ] && mv $H/shB_157.log $H/shB_157.restart1.log
[ -f $H/shB_157.json ] && mv $H/shB_157.json $H/shB_157.restart1.json
echo "==> shB_157 rerun2 $(date +%T)"; bash heavy.sh zh timeout 7200 node --expose-gc $TA/ci4_shB.js ../headless157 $H/shB_157.json > $H/shB_157.log 2>&1; echo "EXIT shB_157 $? end=$(date +%T)"
grep -aE '^(PASS|FAIL|RUN|ERR|SUMMARY)' $H/shB_157.log | cut -c1-200 | tail -8
