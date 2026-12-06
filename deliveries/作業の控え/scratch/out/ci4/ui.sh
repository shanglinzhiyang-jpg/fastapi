#!/bin/bash
# CI4 第1段 U-1・P-1（ブラウザ）：O57zc2、本物の記録（2004 巨人、守られた入力）
# 復旧後（2026-12-06 23時）：メモを足す前の版 O57zc2 の P-1 の不合格（描きなおしの時間）を測りなおす。timeout は heavy.sh の中に移した
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/ci4
bash heavy.sh browser timeout 7200 node ci4_ui.js ../out/dot-npb.O57zc2.html ../work/ci4/in/real_2004_G_O57wa.json $O/ui1.json $O/shots1 > $O/ui1.log 2>&1; echo "EXIT ui1 $?"; grep SUMMARY $O/ui1.log
echo UI_DONE $(date +%T)
