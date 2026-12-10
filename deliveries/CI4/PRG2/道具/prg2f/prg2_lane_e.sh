#!/bin/bash
# CI4 PRG2 PRG-2.5（計画 §10 D46・追記 13）：列 E（ヘッドレス）。正式の試験の前に書いた。書いた時刻は commit を見ること。
#  1) equiv の対照 headless172h0 を作る（prg2_ctrl_g0.py。組み立てと同じ土台の engine.js＝headless172g）。記録は $H/ctrl_g0.log と作業の dir の ctrl_g0.json
#  2) equiv（prg2_equiv_d46.js）：各モード 20 試合・種 601（D45 の正式の試験と同じ数）
#  3) 審査 7 回目の chk7.js（40 試合 種 601・120 試合 種 602）を回し、審査 8 回目の fam8.py と追記 11 の cnt11.py で数える（追記 13 の軽 2：文末の重なりを本番でも数えて報告に書く。線にはしない）
#  道具は scratchpad の work/review7/chk7.js・work/review8/fam8.py（審査役が書いた読むだけの道具。変えない）と、結果/prg2_review/prebuild_O57zh4h/追記11_試し/cnt11.py
source /home/user/fastapi/deliveries/CI4/PRG2/道具/prg2f/prg2_env.sh   # D46：prg2f の値（O57zh4h） || exit 2
trap 'echo "PRG2_LANE_E_DONE $(date +%T)"' EXIT
[ -f $S/$HD/engine.js ] && [ -f $S/headless172g/engine.js ] || { echo "STOP $HD・headless172g が無い"; exit 1; }
CW=$S/out/prg2/prg2f/ctrl_g0
if [ -f $S/${HD}0/engine.js ]; then echo "SKIP ctrl（${HD}0 がもうある）"; else
  echo "==> ctrl_g0 $(date +%T)"; python3 -I $T/prg2_ctrl_g0.py $S/work/prg2/mods_$NAME/tm_O53_99_zzci4r.js $S/headless172g/engine.js $P/辞書 $S/$HD $S/${HD}0 $CW > $H/ctrl_g0.log 2>&1; echo "EXIT ctrl_g0 $?"; tail -3 $H/ctrl_g0.log | cut -c1-300
fi
[ -f $S/${HD}0/engine.js ] || { echo "STOP 対照 ${HD}0 が無い"; exit 1; }
mkdir -p $H/equiv_d46; run hl equiv_d46/equiv_d46 7200 node $T/prg2_equiv_d46.js $S/$HD $S/${HD}0 $P/辞書 $H/equiv_d46/equiv_d46.json --games 20
run hl chk7_40_601 3000 node $S/work/review7/chk7.js $S/$HD $H/chk7_40_601.json 40 601
run hl chk7_120_602 7200 node $S/work/review7/chk7.js $S/$HD $H/chk7_120_602.json 120 602
python3 -I $S/work/review8/fam8.py $H/chk7_40_601.json $H/chk7_120_602.json > $H/fam8.out 2>&1; echo "EXIT fam8 $?"; cat $H/fam8.out
python3 -I $P/結果/prg2_review/prebuild_O57zh4h/追記11_試し/cnt11.py $H/chk7_40_601.json $H/chk7_120_602.json > $H/cnt11.out 2>&1; echo "EXIT cnt11 $?"; cat $H/cnt11.out
