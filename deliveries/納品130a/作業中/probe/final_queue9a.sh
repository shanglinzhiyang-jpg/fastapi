#!/bin/bash
# 納品130a v7（loadlike・K68_BUF/PH_G/FR_MAX をふくむ）の最終の試験・列 A（1本ずつ）。結果は res9/・t9/・ck9/
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; HD=$S/headless175
cd $S/camp; mkdir -p res9 t9 ck9; LOG=res9/final_queue9.log; SV=saves/T2000_0430.json
N="node --expose-gc --max-old-space-size=2096"
say() { echo "$(date -u +%H:%M:%S) A $*" >> $LOG; }
say "start code=$(sha256sum $HD/headless-campaign.js | cut -c1-16)"
gi() { node -e 'try{const c=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));process.stdout.write(String(c.gi))}catch(e){process.stdout.write("-1")}' $1/campaign.json; }
$N probe/shiftsim.js $HD $SV res9/shiftsim.json > res9/shiftsim.log 2>&1; say "shiftsim $(cut -c1-120 res9/shiftsim.log | tr '\n' '|')"
node probe/plan.js $HD $SV spec/D1.json spec/D2.json spec/D2b.json spec/D3.json spec/DF.json > res9/D_plan.jsonl 2>&1; say "D_plan $(node -e 'const L=require("fs").readFileSync(process.argv[1],"utf8").trim().split("\n");console.log(L.map(l=>{try{const o=JSON.parse(l);return o.file+":"+o.planStatus+":"+o.start}catch(e){return l.slice(0,80)}}).join(" "))' $S/camp/res9/D_plan.jsonl)"
$N probe/e_run.js $HD $SV spec/E.json t9/E0 full res9/E0.json > res9/E0.log 2>&1; say "E0 $(tail -1 res9/E0.log)"
$N probe/e_run.js $HD $SV spec/E.json t9/E1 part res9/E1a.json 30 > res9/E1a.log 2>&1; say "E1a $(tail -1 res9/E1a.log)"
for f in t9/E1/state-*.json.gz; do cp $f ck9/E1_$(basename $f); done
$N probe/e_run.js $HD $SV spec/E.json t9/E1 resume res9/E1b.json > res9/E1b.log 2>&1; say "E1b $(tail -1 res9/E1b.log)"
$N probe/e_run.js $HD $SV spec/E.json t9/E2 full res9/E2a.json > res9/E2a.log 2>&1 & P=$!
until [ "$(gi t9/E2)" -ge 2 ] || ! kill -0 $P 2>/dev/null; do sleep 1; done; sleep 6; kill -9 $P 2>/dev/null; wait $P 2>/dev/null
say "E2a killed gi=$(gi t9/E2) files=$(ls t9/E2 | tr '\n' ' ')"
for f in t9/E2/state-*.json.gz; do cp $f ck9/E2_$(basename $f); done
$N probe/e_run.js $HD $SV spec/E.json t9/E2 resume res9/E2b.json > res9/E2b.log 2>&1; say "E2b $(tail -1 res9/E2b.log)"
$N probe/e_run.js $HD $SV spec/E.json t9/E3 full res9/E3a.json > res9/E3a.log 2>&1 & P=$!
until [ "$(gi t9/E3)" -ge 3 ] || ! kill -0 $P 2>/dev/null; do sleep 1; done; sleep 6; kill -TERM $P 2>/dev/null; wait $P 2>/dev/null; RC=$?
say "E3a TERM rc=$RC gi=$(gi t9/E3) status=$(node -e 'const c=require(process.argv[1]);process.stdout.write(c.status+" "+JSON.stringify(c.stop))' $S/camp/t9/E3/campaign.json) log=$(tail -1 res9/E3a.log)"
for f in t9/E3/state-*.json.gz; do cp $f ck9/E3_$(basename $f); done
$N probe/e_run.js $HD $SV spec/E.json t9/E3 resume res9/E3b.json > res9/E3b.log 2>&1; say "E3b $(tail -1 res9/E3b.log)"
$N probe/e_run.js $HD $SV spec/E_always.json t9/Ealw full res9/E_always.json > res9/E_always.log 2>&1; say "E_always $(tail -1 res9/E_always.log)"
$N probe/run.js $HD $SV spec/E_small.json t9/Esm res9/E_small.json > res9/E_small.log 2>&1; say "E_small $(tail -c 300 res9/E_small.log)"
$N probe/run.js $HD $SV spec/E_smallpo.json t9/Esmpo res9/E_smallpo.json > res9/E_smallpo.log 2>&1; say "E_smallpo $(tail -c 300 res9/E_smallpo.log)"
for a in A1 A2 A3 A4; do $N probe/run.js $HD $SV spec/$a.json t9/$a res9/$a.json > res9/$a.log 2>&1; say "$a $(tail -c 200 res9/$a.log)"; done
rm -rf t9/D30; $N probe/blocked_verify.js $HD $SV spec/D30.json t9/D30 res9/blocked_verify.json > res9/blocked_verify.log 2>&1; say "blocked_verify $(tail -c 300 res9/blocked_verify.log)"
rm -rf $S/camp/adc9; node probe/adc_camp.js $HD $SV $S/camp/spec $S/camp/adc9 res9/adc_camp.json > res9/adc_camp.log 2>&1; say "adc $(tail -1 res9/adc_camp.log)"
$N probe/cm19.js $HD $SV res9/cm19.json > res9/cm19.log 2>&1; say "cm19 $(tail -c 300 res9/cm19.log)"
say "LANE_A_DONE"
