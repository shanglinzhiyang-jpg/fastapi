#!/bin/bash
# CI4 PRG2 PRG-0：列 B（ヘッドレスの残り）：P1 の組み立ての記録の写し・P3 の門の試し（prg2_build.py --selftest）・U と P4（単体・場面）・P10（ヘッドレスの保存・再開）・大きさ（P12 の HTML の増えた大きさ・セーブの大きさは列 A の fp）。
# 書いた時刻はファイルの保存の時刻を見ること。
source /home/user/fastapi/deliveries/CI4/PRG2/道具/prg0/prg0_env.sh || exit 2
trap 'echo "PRG0_LANE_B_DONE $(date +%T)"' EXIT
( cd $S/harness && node inputs_protect.js check ) > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
[ -f $S/$HD/engine.js ] && [ -f $S/$BHD/engine.js ] || { echo "STOP $HD・$BHD が無い"; exit 1; }
cp -p $S/out/prg2/build_$NAME/p1_build.json $H/p1_build.json && echo "COPY p1_build"
cp -p $S/out/prg2/build_$NAME/build_$NAME.log $H/build.log 2>/dev/null; cp -p $P/結果/prg0_build/build.json $H/build.json && echo "COPY build.json"
python3 -I $P/道具/prg2_build.py --selftest > $H/p3_selftest.log 2>&1; echo "EXIT p3_selftest $?"; cat $H/p3_selftest.log | cut -c1-300
run hl unit 1800 node $T/prg0_unit.js $S/$HD $H/unit.json
mkdir -p $H/save_work; run hl save 3600 node $T/prg0_save.js $S/$HD $S/$BHD $H/save_work $H/save.json
python3 -I - $F0 $F1 $S/$BHD $S/$HD $H/sizes.json <<'PY'
import json, os, sys
f0, f1, h0, h1, out = sys.argv[1:6]
def dsz(d): return sum(os.path.getsize(os.path.join(r, x)) for r, _, fs in os.walk(d) for x in fs if not r.split(os.sep)[-1].startswith('.'))
o = {'html': {'base': os.path.getsize(f0), 'new': os.path.getsize(f1)}, 'engine': {'base': os.path.getsize(os.path.join(h0, 'engine.js')), 'new': os.path.getsize(os.path.join(h1, 'engine.js'))}}
o['html']['diff'] = o['html']['new'] - o['html']['base']; o['engine']['diff'] = o['engine']['new'] - o['engine']['base']
json.dump(o, open(out, 'w'), ensure_ascii=False, indent=1); print('PRG0_SIZES', json.dumps(o))
PY
