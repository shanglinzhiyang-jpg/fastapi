#!/bin/bash
# CI4 PRG2 PRG-0：ブラウザの試験 prg0_ui.js の回しなおし（計画 §10 D12。3日のセーブの文字を、保存領域への書きこみが終わってから取る道具の版）。
# 1回目の出力は名前を変えて残す（ui_v1_保存中の欄.json・ui_v1・ui_v1.log）。回しなおしは1回だけ。書いた時刻はファイルの保存の時刻を見ること。
source /home/user/fastapi/deliveries/CI4/PRG2/道具/prg0/prg0_env.sh || exit 2
trap 'echo "PRG0_UI2_DONE $(date +%T)"' EXIT
( cd $S/harness && node inputs_protect.js check ) > $H/inputs_ui2.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
[ -f $H/ui.json ] && [ ! -e $H/ui_v1_保存中の欄.json ] && mv $H/ui.json $H/ui_v1_保存中の欄.json
[ -d $H/ui ] && [ ! -e $H/ui_v1 ] && mv $H/ui $H/ui_v1
[ -f $H/ui.log ] && [ ! -e $H/ui_v1.log ] && mv $H/ui.log $H/ui_v1.log
mkdir -p $H/ui; run browser ui 7200 node $T/prg0_ui.js $F1 $S/$HD $ST $H/ui $H/ui.json --livems 900000
grep -a "^PASS\|^FAIL\|^UNVERIFIED" $H/ui.log | cut -c1-200
