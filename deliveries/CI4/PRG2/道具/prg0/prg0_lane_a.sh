#!/bin/bash
# CI4 PRG2 PRG-0：列 A（ヘッドレス。計画 §6 P5・P6・P7・P9 の記録の1つ目の半分＋P2 の「呼ぶ／呼ばない」）。書いた時刻はファイルの保存の時刻を見ること。
#  記録（計画 §6 P5：4つの年・2つの種・legacy と strict・AI の設定の組で1シーズンずつ。8つの組を列 A と列 A2 で半分ずつ）：
#   h1 2004 strict 601 AI5 ・ h2 2004 legacy 602 AI2 ・ h3 2007 strict 602 AI3 ・ h4 2007 legacy 601 AI4
#  （AI1＝全部 1 は 1035 が動かず理由が 0 になる：計画 §10 D9。h0 で 10 試合だけ回し、理由 0・誤り 0 を確かめる）
#  P2：h1 と同じ組を、命令を呼ばずに PRG-0 の版（p2_nocall_new）と土台の版（p2_nocall_base）で回す（セーブの文字・乱数の状態・リーグの成績を h1 とくらべる）。
source /home/user/fastapi/deliveries/CI4/PRG2/道具/prg0/prg0_env.sh || exit 2
trap 'echo "PRG0_LANE_A_DONE $(date +%T)"' EXIT
( cd $S/harness && node inputs_protect.js check ) > $H/inputs_a.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
[ -f $S/$HD/engine.js ] && [ -f $S/$BHD/engine.js ] || { echo "STOP $HD・$BHD が無い"; exit 1; }
run hl h0_ai1 1800 node $T/prg0_season.js $S/$HD $H/h0_ai1 --mode strict --year 2004 --seed 601 --opts "$AI1" --call 1 --games 10
run hl h1 10800 node $T/prg0_season.js $S/$HD $H/h1 --mode strict --year 2004 --seed 601 --opts "$AI5" --call 1
run hl p2_nocall_new 10800 node $T/prg0_season.js $S/$HD $H/p2_nocall_new --mode strict --year 2004 --seed 601 --opts "$AI5" --call 0
run hl p2_nocall_base 10800 node $T/prg0_season.js $S/$BHD $H/p2_nocall_base --mode strict --year 2004 --seed 601 --opts "$AI5" --call 0
run hl h2 10800 node $T/prg0_season.js $S/$HD $H/h2 --mode legacy --year 2004 --seed 602 --opts "$AI2" --call 1
run hl h3 10800 node $T/prg0_season.js $S/$HD $H/h3 --mode strict --year 2007 --seed 602 --opts "$AI3" --call 1
run hl h4 10800 node $T/prg0_season.js $S/$HD $H/h4 --mode legacy --year 2007 --seed 601 --opts "$AI4" --call 1
