#!/bin/bash
# 納品130 v6.3 の最終の試験・列 B：C・B（月の期間）→ 列 A を待つ → 記録の一致・区切り・作りなおし → D1k → m8・same_hl
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; HD=$S/headless174f
cd $S/camp; mkdir -p res7 t7 ck7; LOG=res7/final_queue7.log; SV=saves/T2000_0430.json
N="node --expose-gc --max-old-space-size=2096"
say() { echo "$(date -u +%H:%M:%S) B $*" >> $LOG; }
say "start code=$(sha256sum $HD/headless-campaign.js | cut -c1-16)"
copier() { ( while [ ! -f "$2" ]; do for f in $1/state-*.json.gz; do [ -f "$f" ] && cp -n $f ck7/$3_$(basename $f) 2>/dev/null; done; sleep 2; done; for f in $1/state-*.json.gz; do [ -f "$f" ] && cp -n $f ck7/$3_$(basename $f) 2>/dev/null; done ) & }
copier t7/C res7/C.json C; CP=$!
$N probe/run.js $HD $SV spec/C.json t7/C res7/C.json > res7/C.log 2>&1; say "C $(tail -c 300 res7/C.log)"; sleep 3; kill $CP 2>/dev/null
copier t7/B res7/B.json B; CP=$!
$N probe/run.js $HD $SV spec/B.json t7/B res7/B.json > res7/B.log 2>&1; say "B $(tail -c 400 res7/B.log)"; sleep 3; kill $CP 2>/dev/null
until grep -q LANE_A_DONE $LOG; do sleep 20; done
for k in A1 A2 A3 A4 E0 Ealw Esm Esmpo C B; do node probe/cm07.js t7/$k res7/cm07_$k.json > /dev/null 2>&1; say "cm07 $k $(node -e 'const o=require(process.argv[1]);process.stdout.write(String(o.pass)+" games="+o.gi+" bat="+o.batters.ng+" pit="+o.pitchers.ng+" mis="+o.mismatches.length)' $S/camp/res7/cm07_$k.json 2>&1 | head -c 200)"; done
for k in E2 E3; do node probe/cm15.js t7/$k res7/cm15_$k.json ck7/${k}_state-*.json.gz > /dev/null 2>&1; say "cm15 $k $(head -c 300 res7/cm15_$k.json | tr '\n' ' ')"; done
for k in B C; do node probe/cm15.js t7/$k res7/cm15_$k.json ck7/${k}_state-*.json.gz > /dev/null 2>&1; say "cm15 $k all $(head -c 200 res7/cm15_$k.json | tr '\n' ' ')"; node probe/cm15.js t7/$k res7/cm15_${k}_excl0.json $(ls ck7/${k}_state-*.json.gz | grep -v state-0000) > /dev/null 2>&1; say "cm15 $k excl0 $(head -c 200 res7/cm15_${k}_excl0.json | tr '\n' ' ')"; done
$N probe/reverify.js $HD $SV res7/reverify_v63.json t7/C t7/B t7/A1 t7/A2 t7/A3 t7/A4 t7/E0 t7/E1 t7/E2 t7/E3 t7/Ealw t7/Esm t7/Esmpo > res7/reverify_v63.log 2>&1; say "reverify_v63 $(tail -c 400 res7/reverify_v63.log | tr '\n' ' ')"
rm -rf t7/D1k; $N probe/dur.js $HD $SV spec/D1k.json t7/D1k res7/D1k.json 1000 100 > res7/D1k.log 2>&1; say "D1k $(tail -1 res7/D1k.log | cut -c1-300)"
node --expose-gc --max-old-space-size=2096 $S/work/mem/t/m8.js $HD $S/work/mem/saves/big.json res7/m8_174.json > res7/m8_174.log 2>&1; say "m8 $(tail -c 300 res7/m8_174.log)"
node --max-old-space-size=2096 $S/harness/same_hl.js $HD $S/headless173u > res7/same_hl.log 2>&1; say "same_hl $(tail -2 res7/same_hl.log | tr '\n' ' ')"
say "LANE_B_DONE"
