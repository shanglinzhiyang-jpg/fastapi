#!/bin/bash
# 納品131 CMC-11（版 1・版 2 が 176k と同じ）・CMC-12（エンジン・HTML の sha・same_hl・m8・cm15）。凍結したコード（headless177）で流す。
# 道具は納品130b の camp/probe（run.js・e_run.js・ledger_cmp.js・cm15.js）をそのまま使う。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; HD=$S/headless177; HK=$S/headless176k
cd $S/camp; mkdir -p $S/c131/r7 $S/c131/t7 $S/c131/ck7; R=$S/c131/r7; T=$S/c131/t7; CK=$S/c131/ck7; LOG=$R/compat.log; SV=saves/T2000_0430.json; N="node --expose-gc --max-old-space-size=2096"
say() { echo "$(date -u +%H:%M:%S) $*" >> $LOG; }
ck() { node -e 'try{console.log(require(process.argv[1]).ckpt.sha256.slice(0,16))}catch(e){console.log("none")}' $1/campaign.json; }
copier() { ( while [ ! -f "$2" ]; do for f in $1/state-*.json.gz; do [ -f "$f" ] && cp -n $f $CK/$3_$(basename $f) 2>/dev/null; done; sleep 2; done; for f in $1/state-*.json.gz; do [ -f "$f" ] && cp -n $f $CK/$3_$(basename $f) 2>/dev/null; done ) & }
say "start code=$(sha256sum $HD/headless-campaign.js | cut -c1-16)"
# CMC-11 版 1（A1〜A4・C・E0）：176k の t14/*v1 と同じか
for a in A1 A2 A3 A4 C; do rm -rf $T/${a}v1; $N probe/run.js $HD $SV spec/$a.json $T/${a}v1 $R/${a}v1.json '{"searchVersion":1}' > $R/${a}v1.log 2>&1; say "v1 $a $(node probe/ledger_cmp.js t14/${a}v1 $T/${a}v1) sha176k=$(ck t14/${a}v1) sha177=$(ck $T/${a}v1)"; done
rm -rf $T/E0v1; $N probe/e_run.js $HD $SV spec/E_sv1.json $T/E0v1 full $R/E0v1.json > $R/E0v1.log 2>&1; say "v1 E0 $(node probe/ledger_cmp.js t14/E0v1 $T/E0v1) sha176k=$(ck t14/E0v1) sha177=$(ck $T/E0v1)"
# CMC-11 版 2（A1〜A4・C・B）：176k の t14/* と同じか（176k は書かなければ版 2。177 では版を明示して流す。既定を変えても同じ比べになるように）
for a in A1 A2 A3 A4; do rm -rf $T/$a; $N probe/run.js $HD $SV spec/$a.json $T/$a $R/$a.json '{"searchVersion":2}' > $R/$a.log 2>&1; say "v2 $a $(node probe/ledger_cmp.js t14/$a $T/$a) sha176k=$(ck t14/$a) sha177=$(ck $T/$a)"; done
rm -rf $T/C; copier $T/C $R/C.json C; CP=$!; $N probe/run.js $HD $SV spec/C.json $T/C $R/C.json '{"searchVersion":2}' > $R/C.log 2>&1; sleep 3; kill $CP 2>/dev/null; say "v2 C $(node probe/ledger_cmp.js t14/C $T/C) sha176k=$(ck t14/C) sha177=$(ck $T/C)"
# CMC-11 176k で始めた版 2 の C を 20 試行で止め、177 で再開 → 176k の続けた走り（t14/C）と同じか
rm -rf $T/Cx; $N probe/e_run.js $HK $SV spec/C.json $T/Cx part $R/Cx_a.json 20 > $R/Cx_a.log 2>&1; $N probe/e_run.js $HD $SV spec/C.json $T/Cx resume $R/Cx_b.json > $R/Cx_b.log 2>&1; say "v2 Cx(176k→177) a=$(tail -1 $R/Cx_a.log | cut -c1-120) b=$(tail -1 $R/Cx_b.log | cut -c1-160) $(node probe/ledger_cmp.js t14/C $T/Cx) sha176k=$(ck t14/C) sha177=$(ck $T/Cx)"
rm -rf $T/B; copier $T/B $R/B.json B; CP=$!; $N probe/run.js $HD $SV spec/B.json $T/B $R/B.json '{"searchVersion":2}' > $R/B.log 2>&1; sleep 3; kill $CP 2>/dev/null; say "v2 B $(node probe/ledger_cmp.js t14/B $T/B) sha176k=$(ck t14/B) sha177=$(ck $T/B)"
# CMC-12
say "CMC12 html=$(sha256sum $S/out/dot-npb.O57zk2.html | cut -c1-16) engine177=$(sha256sum $HD/engine.js | cut -c1-16) engine176k=$(sha256sum $HK/engine.js | cut -c1-16)"
for f in headless-api.js headless-trial.js headless-live.js headless-env.js pdb.js; do say "CMC12 same-file $f $(cmp -s $HD/$f $HK/$f && echo SAME || echo DIFF)"; done
for k in C B; do node probe/cm15.js $T/$k $R/cm15_$k.json $CK/${k}_state-*.json.gz > /dev/null 2>&1; say "CMC12 cm15 $k $(head -c 200 $R/cm15_$k.json | tr '\n' ' ')"; done
$N $S/work/mem/t/m8.js $HD $S/work/mem/saves/big.json $R/m8_177.json > $R/m8_177.log 2>&1; say "CMC12 m8 $(tail -c 300 $R/m8_177.log | tr '\n' ' ')"
node --max-old-space-size=2096 $S/harness/same_hl.js $HD $HK > $R/same_hl.log 2>&1; say "CMC12 same_hl $(tail -2 $R/same_hl.log | tr '\n' ' ')"
say "COMPAT_DONE"
