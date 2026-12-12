#!/bin/bash
# 納品130：直した版（雨天中止の日程のずれへの対応＝v6）で、最終の試験をすべて流しなおす（1本ずつ）。結果は res6/・t6/・ck6/
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; HD=$S/headless174f
cd $S/camp; mkdir -p res6 t6 ck6; LOG=res6/final_queue6.log; SV=saves/T2000_0430.json
N="node --expose-gc --max-old-space-size=2096"
say() { echo "$(date -u +%H:%M:%S) $*" >> $LOG; }
say "start code=$(sha256sum $HD/headless-campaign.js | cut -c1-16)"
gi() { node -e 'try{const c=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));process.stdout.write(String(c.gi))}catch(e){process.stdout.write("-1")}' $1/campaign.json; }
copier() { ( while [ ! -f "$2" ]; do for f in $1/state-*.json.gz; do [ -f "$f" ] && cp -n $f ck6/$3_$(basename $f) 2>/dev/null; done; sleep 2; done; for f in $1/state-*.json.gz; do [ -f "$f" ] && cp -n $f ck6/$3_$(basename $f) 2>/dev/null; done ) & }
# --- 雨天中止の場面（試験の中だけで日付を差しかえ）
$N probe/shiftsim.js $HD $SV res6/shiftsim.json > res6/shiftsim.log 2>&1; say "shiftsim $(cut -c1-120 res6/shiftsim.log | tr '\n' '|')"
# --- D：始める前に矛盾・不可能を見つける
node probe/plan.js $HD $SV spec/D1.json spec/D2.json spec/D2b.json spec/D3.json spec/DF.json > res6/D_plan.jsonl 2>&1; say "D_plan $(node -e 'const L=require("fs").readFileSync(process.argv[1],"utf8").trim().split("\n");console.log(L.map(l=>{try{const o=JSON.parse(l);return o.file+":"+o.planStatus+":"+o.start}catch(e){return l.slice(0,80)}}).join(" "))' $S/camp/res6/D_plan.jsonl)"
# --- E0：続けて最後まで
$N probe/e_run.js $HD $SV spec/E.json t6/E0 full res6/E0.json > res6/E0.log 2>&1; say "E0 $(tail -1 res6/E0.log)"
# --- E1：30試行で止める → 区切りを写す → 新しいプロセスで再開
$N probe/e_run.js $HD $SV spec/E.json t6/E1 part res6/E1a.json 30 > res6/E1a.log 2>&1; say "E1a $(tail -1 res6/E1a.log)"
for f in t6/E1/state-*.json.gz; do cp $f ck6/E1_$(basename $f); done
$N probe/e_run.js $HD $SV spec/E.json t6/E1 resume res6/E1b.json > res6/E1b.log 2>&1; say "E1b $(tail -1 res6/E1b.log)"
# --- E2：2試合目を確定した少しあとに SIGKILL → 区切りを写す → 再開
$N probe/e_run.js $HD $SV spec/E.json t6/E2 full res6/E2a.json > res6/E2a.log 2>&1 & P=$!
until [ "$(gi t6/E2)" -ge 2 ] || ! kill -0 $P 2>/dev/null; do sleep 1; done; sleep 6; kill -9 $P 2>/dev/null; wait $P 2>/dev/null
say "E2a killed gi=$(gi t6/E2) files=$(ls t6/E2 | tr '\n' ' ')"
for f in t6/E2/state-*.json.gz; do cp $f ck6/E2_$(basename $f); done
$N probe/e_run.js $HD $SV spec/E.json t6/E2 resume res6/E2b.json > res6/E2b.log 2>&1; say "E2b $(tail -1 res6/E2b.log)"
# --- E3：3試合目を確定した少しあとに SIGTERM → 再開
$N probe/e_run.js $HD $SV spec/E.json t6/E3 full res6/E3a.json > res6/E3a.log 2>&1 & P=$!
until [ "$(gi t6/E3)" -ge 3 ] || ! kill -0 $P 2>/dev/null; do sleep 1; done; sleep 6; kill -TERM $P 2>/dev/null; wait $P 2>/dev/null; RC=$?
say "E3a TERM rc=$RC gi=$(gi t6/E3) status=$(node -e 'const c=require(process.argv[1]);process.stdout.write(c.status+" "+JSON.stringify(c.stop))' $S/camp/t6/E3/campaign.json) log=$(tail -1 res6/E3a.log)"
for f in t6/E3/state-*.json.gz; do cp $f ck6/E3_$(basename $f); done
$N probe/e_run.js $HD $SV spec/E.json t6/E3 resume res6/E3b.json > res6/E3b.log 2>&1; say "E3b $(tail -1 res6/E3b.log)"
# --- CM-06：毎試合 作りなおして確かめる
$N probe/e_run.js $HD $SV spec/E_always.json t6/Ealw full res6/E_always.json > res6/E_always.log 2>&1; say "E_always $(tail -1 res6/E_always.log)"
# --- CM-12：予算を小さくする
$N probe/run.js $HD $SV spec/E_small.json t6/Esm res6/E_small.json > res6/E_small.log 2>&1; say "E_small $(tail -c 300 res6/E_small.log)"
$N probe/run.js $HD $SV spec/E_smallpo.json t6/Esmpo res6/E_smallpo.json > res6/E_smallpo.log 2>&1; say "E_smallpo $(tail -c 300 res6/E_smallpo.log)"
# --- A1〜A4
for a in A1 A2 A3 A4; do $N probe/run.js $HD $SV spec/$a.json t6/$a res6/$a.json > res6/$a.log 2>&1; say "$a $(tail -c 200 res6/$a.log)"; done
# --- C（月の期間）
copier t6/C res6/C.json C; CP=$!
$N probe/run.js $HD $SV spec/C.json t6/C res6/C.json > res6/C.log 2>&1; say "C $(tail -c 300 res6/C.log)"; sleep 3; kill $CP 2>/dev/null
# --- B（23試合で6条件）
copier t6/B res6/B.json B; CP=$!
$N probe/run.js $HD $SV spec/B.json t6/B res6/B.json > res6/B.log 2>&1; say "B $(tail -c 400 res6/B.log)"; sleep 3; kill $CP 2>/dev/null
# --- 記録の一致（CM-07）・区切りの不変（CM-15）
for k in A1 A2 A3 A4 E0 Ealw Esm Esmpo C B; do node probe/cm07.js t6/$k res6/cm07_$k.json > /dev/null 2>&1; say "cm07 $k $(node -e 'const o=require(process.argv[1]);process.stdout.write(String(o.pass)+" games="+o.gi+" bat="+o.batters.ng+" pit="+o.pitchers.ng+" mis="+o.mismatches.length)' $S/camp/res6/cm07_$k.json 2>&1 | head -c 200)"; done
for k in B C E2 E3; do node probe/cm15.js t6/$k res6/cm15_$k.json ck6/${k}_state-*.json.gz > /dev/null 2>&1; say "cm15 $k $(head -c 300 res6/cm15_$k.json | tr '\n' ' ')"; done
# --- CM-10・CM-12：同じ試合で 1000 回（HARD を満たす候補がない → blocked）
$N probe/dur.js $HD $SV spec/D1k.json t6/D1k res6/D1k.json 1000 100 > res6/D1k.log 2>&1; say "D1k $(tail -1 res6/D1k.log | cut -c1-300)"
# --- CM-19・AI DIRECT・headless-cli
$N probe/cm19.js $HD $SV res6/cm19.json > res6/cm19.log 2>&1; say "cm19 $(tail -c 300 res6/cm19.log)"
rm -rf $S/camp/adc6; node probe/adc_camp.js $HD $SV $S/camp/spec $S/camp/adc6 res6/adc_camp.json > res6/adc_camp.log 2>&1; say "adc $(tail -1 res6/adc_camp.log)"
# --- CM-17：173u の試行（m8）・CM-08：通常のシーズンが 173u と同じ
node --expose-gc --max-old-space-size=2096 $S/work/mem/t/m8.js $HD $S/work/mem/saves/big.json res6/m8_174.json > res6/m8_174.log 2>&1; say "m8 $(tail -c 300 res6/m8_174.log)"
node --max-old-space-size=2096 $S/harness/same_hl.js $HD $S/headless173u > res6/same_hl.log 2>&1; say "same_hl $(tail -2 res6/same_hl.log | tr '\n' ' ')"
# --- v5 と同じ動き（games の期間）：比べる試験の2本・耐久の初めの 1000 試行
for x in "X 1 smart" "Y 1 naive"; do set -- $x; $N probe/cmp.js $HD $SV $1 $2 $3 res6/cmpeq_$1$2_$3.json > res6/cmpeq_$1$2_$3.log 2>&1; say "cmpeq $1$2 $3 $(tail -1 res6/cmpeq_$1$2_$3.log | cut -c1-200)"; done
rm -rf t6/Feq; node --expose-gc --max-old-space-size=2096 probe/dur2.js $HD $SV spec/D10k.json t6/Feq res6/Feq.json 1000 100 > res6/Feq.log 2>&1; say "Feq $(tail -1 res6/Feq.log | cut -c1-300)"
say "QUEUE_DONE"
