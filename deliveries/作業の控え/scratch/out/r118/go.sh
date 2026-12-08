#!/bin/bash
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
echo "r118 start $(date -u +%H:%M:%S)" > $S/out/r118/started.txt
# 試験の入力の台帳（inputs/MANIFEST.json）を確かめる。無いものは保管の写しから戻す（ログに出す）。中身がちがうものがあれば始めない
(cd $S/harness && node inputs_protect.js check --restore) > $S/out/r118/inputs_check.log 2>&1 || { echo "inputs check FAILED（inputs_check.log）" >> $S/out/r118/started.txt; exit 1; }
(cd $S/harness && node bp5_ledger.js ../headless152z $S/work/bp10/r118/ledger > $S/out/r118/ledger.log 2>&1) # MAP-25 が読む台帳（r100map の隣の ledger）を先に作る（r96 で忘れた準備）
bash $S/out/r118/run.sh & bash $S/out/r118/p61.sh & wait
echo "r118 end $(date -u +%H:%M:%S)" >> $S/out/r118/started.txt
# 終わったら、出力のサブフォルダの作業用の大きなファイルを縮める（ディスクの空きのため。消さない。gunzip でもどる）
python3 -I $S/work/gz_reg.py $S/out/r118 >> $S/out/r118/started.txt 2>&1
