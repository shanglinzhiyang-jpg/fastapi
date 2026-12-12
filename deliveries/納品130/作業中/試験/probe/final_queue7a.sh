#!/bin/bash
# 納品130 v6.3（試行を毎回 写しから戻した状態で走らせる）の最終の試験・列 A（1本ずつ）。結果は res7/・t7/・ck7/
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; HD=$S/headless174f
cd $S/camp; mkdir -p res7 t7 ck7; LOG=res7/final_queue7.log; SV=saves/T2000_0430.json
N="node --expose-gc --max-old-space-size=2096"
say() { echo "$(date -u +%H:%M:%S) A $*" >> $LOG; }
say "start code=$(sha256sum $HD/headless-campaign.js | cut -c1-16)"
gi() { node -e 'try{const c=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));process.stdout.write(String(c.gi))}catch(e){process.stdout.write("-1")}' $1/campaign.json; }
# --- v6 で作ったキャンペーン（印なし）を v6.3 の確かめ（前の動きをまねる）で作りなおす：原因の確かめ
$N probe/reverify.js $HD $SV res7/reverify_v6dirs_mirror.json t6/C t6/B t6/A1 t6/A2 t6/A3 t6/A4 t6/E0 t6/E1 t6/E2 t6/E3 t6/Ealw t6/Esm t6/Esmpo > res7/reverify_v6dirs_mirror.log 2>&1; say "reverify_v6dirs_mirror $(tail -c 400 res7/reverify_v6dirs_mirror.log | tr '\n' ' ')"
$N probe/shiftsim.js $HD $SV res7/shiftsim.json > res7/shiftsim.log 2>&1; say "shiftsim $(cut -c1-120 res7/shiftsim.log | tr '\n' '|')"
node probe/plan.js $HD $SV spec/D1.json spec/D2.json spec/D2b.json spec/D3.json spec/DF.json > res7/D_plan.jsonl 2>&1; say "D_plan $(node -e 'const L=require("fs").readFileSync(process.argv[1],"utf8").trim().split("\n");console.log(L.map(l=>{try{const o=JSON.parse(l);return o.file+":"+o.planStatus+":"+o.start}catch(e){return l.slice(0,80)}}).join(" "))' $S/camp/res7/D_plan.jsonl)"
$N probe/e_run.js $HD $SV spec/E.json t7/E0 full res7/E0.json > res7/E0.log 2>&1; say "E0 $(tail -1 res7/E0.log)"
$N probe/e_run.js $HD $SV spec/E.json t7/E1 part res7/E1a.json 30 > res7/E1a.log 2>&1; say "E1a $(tail -1 res7/E1a.log)"
for f in t7/E1/state-*.json.gz; do cp $f ck7/E1_$(basename $f); done
$N probe/e_run.js $HD $SV spec/E.json t7/E1 resume res7/E1b.json > res7/E1b.log 2>&1; say "E1b $(tail -1 res7/E1b.log)"
$N probe/e_run.js $HD $SV spec/E.json t7/E2 full res7/E2a.json > res7/E2a.log 2>&1 & P=$!
until [ "$(gi t7/E2)" -ge 2 ] || ! kill -0 $P 2>/dev/null; do sleep 1; done; sleep 6; kill -9 $P 2>/dev/null; wait $P 2>/dev/null
say "E2a killed gi=$(gi t7/E2) files=$(ls t7/E2 | tr '\n' ' ')"
for f in t7/E2/state-*.json.gz; do cp $f ck7/E2_$(basename $f); done
$N probe/e_run.js $HD $SV spec/E.json t7/E2 resume res7/E2b.json > res7/E2b.log 2>&1; say "E2b $(tail -1 res7/E2b.log)"
$N probe/e_run.js $HD $SV spec/E.json t7/E3 full res7/E3a.json > res7/E3a.log 2>&1 & P=$!
until [ "$(gi t7/E3)" -ge 3 ] || ! kill -0 $P 2>/dev/null; do sleep 1; done; sleep 6; kill -TERM $P 2>/dev/null; wait $P 2>/dev/null; RC=$?
say "E3a TERM rc=$RC gi=$(gi t7/E3) status=$(node -e 'const c=require(process.argv[1]);process.stdout.write(c.status+" "+JSON.stringify(c.stop))' $S/camp/t7/E3/campaign.json) log=$(tail -1 res7/E3a.log)"
for f in t7/E3/state-*.json.gz; do cp $f ck7/E3_$(basename $f); done
$N probe/e_run.js $HD $SV spec/E.json t7/E3 resume res7/E3b.json > res7/E3b.log 2>&1; say "E3b $(tail -1 res7/E3b.log)"
$N probe/e_run.js $HD $SV spec/E_always.json t7/Ealw full res7/E_always.json > res7/E_always.log 2>&1; say "E_always $(tail -1 res7/E_always.log)"
$N probe/run.js $HD $SV spec/E_small.json t7/Esm res7/E_small.json > res7/E_small.log 2>&1; say "E_small $(tail -c 300 res7/E_small.log)"
$N probe/run.js $HD $SV spec/E_smallpo.json t7/Esmpo res7/E_smallpo.json > res7/E_smallpo.log 2>&1; say "E_smallpo $(tail -c 300 res7/E_smallpo.log)"
for a in A1 A2 A3 A4; do $N probe/run.js $HD $SV spec/$a.json t7/$a res7/$a.json > res7/$a.log 2>&1; say "$a $(tail -c 200 res7/$a.log)"; done
rm -rf t7/D30; $N probe/blocked_verify.js $HD $SV spec/D30.json t7/D30 res7/blocked_verify.json > res7/blocked_verify.log 2>&1; say "blocked_verify $(tail -c 300 res7/blocked_verify.log)"
rm -rf $S/camp/adc7; node probe/adc_camp.js $HD $SV $S/camp/spec $S/camp/adc7 res7/adc_camp.json > res7/adc_camp.log 2>&1; say "adc $(tail -1 res7/adc_camp.log)"
$N probe/cm19.js $HD $SV res7/cm19.json > res7/cm19.log 2>&1; say "cm19 $(tail -c 300 res7/cm19.log)"
say "LANE_A_DONE"
