#!/bin/bash
# 納品130b CMB-05：(a) searchVersion:1 で A1〜A4・C・E0 を headless176 で流す（130a の res9/t9 と比べる）。(b) 130a（headless175）で C を途中まで流して止め、headless176 で再開する
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; HD=$S/headless176; H7=$S/headless175
cd $S/camp; mkdir -p res10 t10; LOG=res10/cmb05.log; SV=saves/T2000_0430.json; N="node --expose-gc --max-old-space-size=2096"
say() { echo "$(date -u +%H:%M:%S) $*" >> $LOG; }
say "start code=$(sha256sum $HD/headless-campaign.js | cut -c1-16)"
for a in A1 A2 A3 A4 C; do $N probe/run.js $HD $SV spec/$a.json t10/${a}v1 res10/${a}v1.json '{"searchVersion":1}' > res10/${a}v1.log 2>&1; say "$a v1 $(tail -c 200 res10/${a}v1.log | tr '\n' ' ')"; done
$N probe/e_run.js $HD $SV spec/E_sv1.json t10/E0v1 full res10/E0v1.json > res10/E0v1.log 2>&1; say "E0 v1 $(tail -1 res10/E0v1.log)"
# (b) 130a の版で C を 300 試行まで → 止める → 130b の版で再開
$N probe/e_run.js $H7 $SV spec/C.json t10/Cx part res10/Cx_a.json 300 > res10/Cx_a.log 2>&1; say "Cx a(175) $(tail -1 res10/Cx_a.log)"
$N probe/e_run.js $HD $SV spec/C.json t10/Cx resume res10/Cx_b.json > res10/Cx_b.log 2>&1; say "Cx b(176) $(tail -1 res10/Cx_b.log)"
for a in A1 A2 A3 A4 C; do say "cmp $a $(node probe/ledger_cmp.js t9/$a t10/${a}v1) sha9=$(node -e 'console.log(require(process.argv[1]).ckpt.sha256.slice(0,16))' $S/camp/t9/$a/campaign.json) sha10=$(node -e 'console.log(require(process.argv[1]).ckpt.sha256.slice(0,16))' $S/camp/t10/${a}v1/campaign.json)"; done
say "cmp E0 $(node probe/ledger_cmp.js t9/E0 t10/E0v1) sha9=$(node -e 'console.log(require(process.argv[1]).ckpt.sha256.slice(0,16))' $S/camp/t9/E0/campaign.json) sha10=$(node -e 'console.log(require(process.argv[1]).ckpt.sha256.slice(0,16))' $S/camp/t10/E0v1/campaign.json)"
say "cmp Cx $(node probe/ledger_cmp.js t9/C t10/Cx) sha9=$(node -e 'console.log(require(process.argv[1]).ckpt.sha256.slice(0,16))' $S/camp/t9/C/campaign.json) sha10=$(node -e 'console.log(require(process.argv[1]).ckpt.sha256.slice(0,16))' $S/camp/t10/Cx/campaign.json)"
say "CMB05_DONE"
