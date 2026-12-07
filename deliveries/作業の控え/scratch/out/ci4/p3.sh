#!/bin/bash
# CI4 P-3 の測りなおし（替えられていない時計）。先着順（優先の旗なし）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/ci4/f; SV=../work/ci4/in/real_2004_G_O57wa.json
echo "==> p3 $(date +%T)"; bash heavy.sh hl timeout 1800 node ci4_p3.js ../headless152c $SV $O/p3.json > $O/p3.log 2>&1; echo "EXIT p3 $?"; grep -a SUMMARY $O/p3.log
echo "CI4_P3_DONE $(date +%T)"
