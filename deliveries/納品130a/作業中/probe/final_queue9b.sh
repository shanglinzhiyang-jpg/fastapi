#!/bin/bash
# 納品130a v7 の最終の試験・列 B：C → 振替試合の直後の区切りからの再開（CMA-02）→ B → 列 A を待つ → 記録の一致・区切り・作りなおし → crbuf_loss → D1k → m8・same_hl
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; HD=$S/headless175
cd $S/camp; mkdir -p res9 t9 ck9; LOG=res9/final_queue9.log; SV=saves/T2000_0430.json
N="node --expose-gc --max-old-space-size=2096"
say() { echo "$(date -u +%H:%M:%S) B $*" >> $LOG; }
say "start code=$(sha256sum $HD/headless-campaign.js | cut -c1-16)"
copier() { ( while [ ! -f "$2" ]; do for f in $1/state-*.json.gz; do [ -f "$f" ] && cp -n $f ck9/$3_$(basename $f) 2>/dev/null; done; sleep 2; done; for f in $1/state-*.json.gz; do [ -f "$f" ] && cp -n $f ck9/$3_$(basename $f) 2>/dev/null; done ) & }
copier t9/C res9/C.json C; CP=$!
$N probe/run.js $HD $SV spec/C.json t9/C res9/C.json > res9/C.log 2>&1; say "C $(tail -c 300 res9/C.log)"; sleep 3; kill $CP 2>/dev/null
# CMA-02：振替試合の候補が残る試合（同じ日に次の試合がある試合）を確定した直後で止め、別のプロセスで再開。探索の途中の点も1つ
PTS=$(node probe/cp_points.js t9/C); say "CP points $PTS"
for p in $PTS; do T=${p##*:}; rm -rf t9/CP$T; $N probe/e_run.js $HD $SV spec/C.json t9/CP$T part res9/CP${T}a.json $T > res9/CP${T}a.log 2>&1; $N probe/e_run.js $HD $SV spec/C.json t9/CP$T resume res9/CP${T}b.json > res9/CP${T}b.log 2>&1; say "CP $p a=$(tail -1 res9/CP${T}a.log | cut -c1-160) b=$(tail -1 res9/CP${T}b.log)"; done
copier t9/B res9/B.json B; CP=$!
$N probe/run.js $HD $SV spec/B.json t9/B res9/B.json > res9/B.log 2>&1; say "B $(tail -c 400 res9/B.log)"; sleep 3; kill $CP 2>/dev/null
until grep -q LANE_A_DONE $LOG; do sleep 20; done
for k in A1 A2 A3 A4 E0 Ealw Esm Esmpo C B; do node probe/cm07.js t9/$k res9/cm07_$k.json > /dev/null 2>&1; say "cm07 $k $(node -e 'const o=require(process.argv[1]);process.stdout.write(String(o.pass)+" games="+o.gi+" bat="+o.batters.ng+" pit="+o.pitchers.ng+" mis="+o.mismatches.length)' $S/camp/res9/cm07_$k.json 2>&1 | head -c 200)"; done
for k in E2 E3; do node probe/cm15.js t9/$k res9/cm15_$k.json ck9/${k}_state-*.json.gz > /dev/null 2>&1; say "cm15 $k $(head -c 300 res9/cm15_$k.json | tr '\n' ' ')"; done
for k in B C; do node probe/cm15.js t9/$k res9/cm15_$k.json ck9/${k}_state-*.json.gz > /dev/null 2>&1; say "cm15 $k all $(head -c 200 res9/cm15_$k.json | tr '\n' ' ')"; node probe/cm15.js t9/$k res9/cm15_${k}_excl0.json $(ls ck9/${k}_state-*.json.gz | grep -v state-0000) > /dev/null 2>&1; say "cm15 $k excl0 $(head -c 200 res9/cm15_${k}_excl0.json | tr '\n' ' ')"; done
$N probe/reverify.js $HD $SV res9/reverify_v7.json t9/C t9/B t9/A1 t9/A2 t9/A3 t9/A4 t9/E0 t9/E1 t9/E2 t9/E3 t9/Ealw t9/Esm t9/Esmpo > res9/reverify_v7.log 2>&1; say "reverify_v7 $(tail -c 600 res9/reverify_v7.log | tr '\n' ' ')"
GN=3 $N probe/crbuf_loss.js $HD $SV t9/C res9/crbuf_loss_C3.json > res9/crbuf_loss_C3.log 2>&1; say "crbuf_loss $(tail -c 400 res9/crbuf_loss_C3.log)"
$N probe/cp_sweep.js $HD $SV t9/C res9/cp_sweep_C.json > res9/cp_sweep_C.log 2>&1; say "cp_sweep $(tail -1 res9/cp_sweep_C.log | cut -c1-300)"
rm -rf t9/D1k; $N probe/dur.js $HD $SV spec/D1k.json t9/D1k res9/D1k.json 1000 100 > res9/D1k.log 2>&1; say "D1k $(tail -1 res9/D1k.log | cut -c1-300)"
node --expose-gc --max-old-space-size=2096 $S/work/mem/t/m8.js $HD $S/work/mem/saves/big.json res9/m8_175.json > res9/m8_175.log 2>&1; say "m8 $(tail -c 300 res9/m8_175.log)"
node --max-old-space-size=2096 $S/harness/same_hl.js $HD $S/headless173u > res9/same_hl.log 2>&1; say "same_hl $(tail -2 res9/same_hl.log | tr '\n' ' ')"
say "LANE_B_DONE"
