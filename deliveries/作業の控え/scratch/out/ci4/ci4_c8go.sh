#!/bin/bash
# 2026-12-07：S1 の時間だけの試験（S-6、ほかの重い試験なし）が終わるのを待ってから、O57zc8・headless152h を作り（ビルドのガード・警告なし）、K-5 を測り、列（ui・a・b）を入れる。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
until grep -q "time-only end" work/s1/t/t_solo.txt 2>/dev/null; do sleep 20; done
echo "S1 time-only ended; build start $(date +%T)"
TPL=headless147 bash work/ci4/rbc.sh O57zc8 work/ci4/mods_c8 headless152h || { echo "CI4_C8_BUILD_FAIL $(date +%T)"; exit 1; }
grep -E "refused|WARNING" work/ci4/build_O57zc8.log && { echo "CI4_C8_BUILD_WARN"; exit 1; }
python3 -I work/ci4/k5.py O57z4 O57zc8 work/ci4/mods_c8/tm_O53_99_zzci4a.js out/ci4/k/k5.json > out/ci4/k/k5.log 2>&1; echo "EXIT k5 $?"; tail -3 out/ci4/k/k5.log
for x in ui b a; do setsid nohup bash out/ci4/ci4_c8$x.sh > out/ci4/ci4_c8$x.out 2>&1 < /dev/null & sleep 2; done
echo "CI4_C8_LAUNCHED $(date +%T)"
