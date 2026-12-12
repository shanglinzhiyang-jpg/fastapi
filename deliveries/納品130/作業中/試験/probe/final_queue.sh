#!/bin/bash
# 納品130：最終のコードで流す試験（1本ずつ）。B が終わるのを待ってから始める。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; HD=$S/headless174
cd $S/camp; LOG=res/final_queue.log; SV=saves/T2000_0430.json
N="node --expose-gc --max-old-space-size=2096"
say() { echo "$(date -u +%H:%M:%S) $*" >> $LOG; }
WAITPID=${1:-}
if [ -n "$WAITPID" ]; then say "wait for pid $WAITPID"; while kill -0 $WAITPID 2>/dev/null; do sleep 20; done; fi
say "start"
gi() { node -e 'try{const c=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));process.stdout.write(String(c.gi))}catch(e){process.stdout.write("-1")}' $1/campaign.json; }
# --- E0：続けて最後まで
$N probe/e_run.js $HD $SV spec/E.json t/E0 full res/E0.json > res/E0.log 2>&1; say "E0 $(tail -1 res/E0.log)"
# --- E1：30試行で止める（別プロセス）→ 区切りを写す → 新しいプロセスで再開
$N probe/e_run.js $HD $SV spec/E.json t/E1 part res/E1a.json 30 > res/E1a.log 2>&1; say "E1a $(tail -1 res/E1a.log)"
mkdir -p ck; for f in t/E1/state-*.json.gz; do cp $f ck/E1_$(basename $f); done
$N probe/e_run.js $HD $SV spec/E.json t/E1 resume res/E1b.json > res/E1b.log 2>&1; say "E1b $(tail -1 res/E1b.log)"
# --- E2：2試合目を確定した少しあとに SIGKILL → 区切りを写す → 再開
$N probe/e_run.js $HD $SV spec/E.json t/E2 full res/E2a.json > res/E2a.log 2>&1 & P=$!
until [ "$(gi t/E2)" -ge 2 ] || ! kill -0 $P 2>/dev/null; do sleep 1; done; sleep 6; kill -9 $P 2>/dev/null; wait $P 2>/dev/null
say "E2a killed gi=$(gi t/E2) files=$(ls t/E2 | tr '\n' ' ')"
for f in t/E2/state-*.json.gz; do cp $f ck/E2_$(basename $f); done
$N probe/e_run.js $HD $SV spec/E.json t/E2 resume res/E2b.json > res/E2b.log 2>&1; say "E2b $(tail -1 res/E2b.log)"
# --- E3：3試合目を確定した少しあとに SIGTERM（ふつうの止め方）→ 再開
$N probe/e_run.js $HD $SV spec/E.json t/E3 full res/E3a.json > res/E3a.log 2>&1 & P=$!
until [ "$(gi t/E3)" -ge 3 ] || ! kill -0 $P 2>/dev/null; do sleep 1; done; sleep 6; kill -TERM $P 2>/dev/null; wait $P 2>/dev/null; RC=$?
say "E3a TERM rc=$RC gi=$(gi t/E3) status=$(node -e 'const c=require(process.argv[1]);process.stdout.write(c.status+" "+JSON.stringify(c.stop))' $S/camp/t/E3/campaign.json) log=$(tail -1 res/E3a.log)"
for f in t/E3/state-*.json.gz; do cp $f ck/E3_$(basename $f); done
$N probe/e_run.js $HD $SV spec/E.json t/E3 resume res/E3b.json > res/E3b.log 2>&1; say "E3b $(tail -1 res/E3b.log)"
# --- CM-06：毎試合 作りなおして確かめる
$N probe/e_run.js $HD $SV spec/E_always.json t/Ealw full res/E_always.json > res/E_always.log 2>&1; say "E_always $(tail -1 res/E_always.log)"
# --- CM-12：予算を小さくする
$N probe/run.js $HD $SV spec/E_small.json t/Esm res/E_small.json > res/E_small.log 2>&1; say "E_small $(tail -c 300 res/E_small.log)"
$N probe/run.js $HD $SV spec/E_smallpo.json t/Esmpo res/E_smallpo.json > res/E_smallpo.log 2>&1; say "E_smallpo $(tail -c 300 res/E_smallpo.log)"
# --- A1〜A4・C（最終のコードで）
for a in A1 A2 A3 A4; do $N probe/run.js $HD $SV spec/$a.json t/$a res/$a.json > res/$a.log 2>&1; say "$a $(tail -c 200 res/$a.log)"; done
( while [ ! -f res/C.json ]; do for f in t/C/state-*.json.gz; do [ -f "$f" ] && cp -n $f ck/C_$(basename $f) 2>/dev/null; done; sleep 3; done ) & CP=$!
$N probe/run.js $HD $SV spec/C.json t/C res/C.json > res/C.log 2>&1; say "C $(tail -c 200 res/C.log)"; kill $CP 2>/dev/null
# --- CM-10・CM-12：同じ試合で 1000 回（HARD を満たす候補がない → blocked）
$N probe/dur.js $HD $SV spec/D1k.json t/D1k res/D1k.json 1000 100 > res/D1k.log 2>&1; say "D1k $(tail -1 res/D1k.log)"
# --- CM-19・AI DIRECT・headless-cli
$N probe/cm19.js $HD $SV res/cm19.json > res/cm19.log 2>&1; say "cm19 $(tail -c 300 res/cm19.log)"
node probe/adc_camp.js $HD $SV $S/camp/spec $S/camp/adcF res/adc_camp.json > res/adc_camp.log 2>&1; say "adc $(tail -1 res/adc_camp.log)"
# --- CM-17：173u の試行（m8）・CM-08：通常のシーズンが 173u と同じ
node --expose-gc --max-old-space-size=2096 $S/work/mem/t/m8.js $HD $S/work/mem/saves/big.json res/m8_174.json > res/m8_174.log 2>&1; say "m8 $(tail -c 300 res/m8_174.log)"
node --max-old-space-size=2096 $S/harness/same_hl.js $HD $S/headless173u > res/same_hl.log 2>&1; say "same_hl $(tail -2 res/same_hl.log | tr '\n' ' ')"
say "QUEUE_DONE"
