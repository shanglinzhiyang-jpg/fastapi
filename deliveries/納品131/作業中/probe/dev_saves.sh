#!/bin/bash
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/c131; HD=$S/headless176k
node probe/mksave.js $HD G 2009 2009-04-15 saves/G2009_0415.json > logs/mk_G2009.log 2>&1
node probe/mksave.js $HD T 2020 2020-07-01 saves/T2020_0701.json > logs/mk_T2020.log 2>&1
node --max-old-space-size=2048 probe/inj.js $HD $S/camp/saves/T2000_0430.json 40 res/inj_T2000.json > logs/inj_T2000.log 2>&1
node --max-old-space-size=2048 probe/inj.js $HD saves/G2009_0415.json 40 res/inj_G2009.json > logs/inj_G2009.log 2>&1
node --max-old-space-size=2048 probe/inj.js $HD saves/T2020_0701.json 40 res/inj_T2020.json > logs/inj_T2020.log 2>&1
node --max-old-space-size=2048 probe/inj.js $HD $S/camp/saves/F2005_0531.json 40 res/inj_F2005.json > logs/inj_F2005.log 2>&1
echo ALL DONE > logs/dev_saves.done
