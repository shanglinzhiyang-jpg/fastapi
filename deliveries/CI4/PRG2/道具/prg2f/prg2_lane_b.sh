#!/bin/bash
# CI4 PRG2 PRG-2（prg1_lane_b.sh の写し。計画 §10 D22）：列 B（ヘッドレスの残り）：P1 の組み立ての記録の写し・P3 の門の試し・U と P4（単体・場面）・P10（ヘッドレスの保存・再開。道具は PRG-0 の prg0_save.js）・大きさ。
# 書いた時刻はファイルの保存の時刻を見ること。
source /home/user/fastapi/deliveries/CI4/PRG2/道具/prg2f/prg2_env.sh   # D46：prg2f の値（O57zh4h） || exit 2
trap 'echo "PRG2_LANE_B_DONE $(date +%T)"' EXIT
( cd $S/harness && node inputs_protect.js check ) > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
[ -f $S/$HD/engine.js ] && [ -f $S/$BHD/engine.js ] || { echo "STOP $HD・$BHD が無い"; exit 1; }
cp -p $S/out/prg2/build_$NAME/p1_build.json $H/p1_build.json && echo "COPY p1_build"
cp -p $S/out/prg2/build_$NAME/build_$NAME.log $H/build.log 2>/dev/null; cp -p $P/結果/prg2f_build/build.json $H/build.json && echo "COPY build.json"   # 計画 §10 D42：PRG-2.2 の組み立ての出力
python3 -I $T/prg2_build5.py --selftest $S/$BHD/engine.js > $H/p3_selftest.log 2>&1;   # D46：門 版9（prg2_build5 は build・gate2〜gate5 と上書きの requires の自己試験を回す）。
#   # D45：門 版8（prg2_build・gate2・gate3・gate4 の自己試験）。D42 は版7（prg2_build3）
 echo "EXIT p3_selftest $?"; cat $H/p3_selftest.log | cut -c1-300
run hl unit 3600 node $T/prg2_unit.js $S/$HD $H/unit.json
mkdir -p $H/save_work; run hl save 3600 node $T/prg2_save.js $S/$HD $S/$BHD $H/save_work $H/save.json   # 計画 §10 D27：詳しいの表示の確かめを直した写し
python3 -I - $F0 $F1 $S/$BHD $S/$HD $H/sizes.json <<'PY'
import json, os, sys
f0, f1, h0, h1, out = sys.argv[1:6]
o = {'html': {'base': os.path.getsize(f0), 'new': os.path.getsize(f1)}, 'engine': {'base': os.path.getsize(os.path.join(h0, 'engine.js')), 'new': os.path.getsize(os.path.join(h1, 'engine.js'))}}
o['html']['diff'] = o['html']['new'] - o['html']['base']; o['engine']['diff'] = o['engine']['new'] - o['engine']['base']
json.dump(o, open(out, 'w'), ensure_ascii=False, indent=1); print('PRG2_SIZES', json.dumps(o))
PY
