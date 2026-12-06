#!/bin/bash
# CI4 第1段：本物の記録の確かめ（quick → real）と fixture（fix）を、ヘッドレス1つ分の枠で順に
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/ci4
node ci4_quick.js ../headless150c ../work/ci4/in/real_2004_G_O57wa.json $O/quick1.json > $O/quick1.log 2>&1; echo "EXIT quick $?"
node ci4_real.js ../out/dot-npb.O57zc1.html ../work/ci4/in/real_2004_G_O57wa.json $O/quick1.json $O/real1.json > $O/real1.log 2>&1; echo "EXIT real $?"; grep SUMMARY $O/real1.log
node ci4_fix.js ../headless150c ../work/ci4/in/real_2004_G_O57wa.json $O/fix1.json > $O/fix1.log 2>&1; echo "EXIT fix $?"; grep SUMMARY $O/fix1.log
