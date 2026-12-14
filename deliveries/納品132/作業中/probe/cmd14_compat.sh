#!/bin/bash
# 納品132 CMD-14（互換）・CMD-15（エンジン・HTML の sha・same_hl・m8・cm15）。固めた headless180 と、納品131 の headless179 を同じ組で流して比べる。1 つずつ流す。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; H0=$S/headless179; H1=${HD:-$S/headless180}
cd $S/camp; R=$S/c132/cm/r; T=$S/c132/cm/t; CK=$S/c132/cm/ck; mkdir -p $R $T $CK; LOG=$R/compat.log; SV=saves/T2000_0430.json; N="node --expose-gc --max-old-space-size=2096"
say() { echo "$(date -u +%H:%M:%S) $*" >> $LOG; }
ck() { node -e 'try{console.log(require(process.argv[1]).ckpt.sha256.slice(0,16))}catch(e){console.log("none")}' $1/campaign.json; }
copier() { ( while [ ! -f "$2" ]; do for f in $1/state-*.json.gz; do [ -f "$f" ] && cp -n $f $CK/$3_$(basename $f) 2>/dev/null; done; sleep 2; done; for f in $1/state-*.json.gz; do [ -f "$f" ] && cp -n $f $CK/$3_$(basename $f) 2>/dev/null; done ) & }
both() { # <名前> <save> <spec> <上書きJSON>
  local k=$1; for v in 179 180; do H=$H0; [ $v = 180 ] && H=$H1; rm -rf $T/$v/$k; mkdir -p $T/$v; $N probe/run.js $H $2 $3 $T/$v/$k $R/${k}_$v.json "$4" > $R/${k}_$v.log 2>&1; done
  say "$k $(node probe/ledger_cmp.js $T/179/$k $T/180/$k) sha179=$(ck $T/179/$k) sha180=$(ck $T/180/$k)"; }
say "start code180=$(sha256sum $H1/headless-campaign.js | cut -c1-16) code179=$(sha256sum $H0/headless-campaign.js | cut -c1-16)"
# 版 1
for a in A1 A2 A3 A4 C; do both ${a}v1 $SV spec/$a.json '{"searchVersion":1}'; done
for v in 179 180; do H=$H0; [ $v = 180 ] && H=$H1; rm -rf $T/$v/E0v1; $N probe/e_run.js $H $SV spec/E_sv1.json $T/$v/E0v1 full $R/E0v1_$v.json > $R/E0v1_$v.log 2>&1; done; say "E0v1 $(node probe/ledger_cmp.js $T/179/E0v1 $T/180/E0v1) sha179=$(ck $T/179/E0v1) sha180=$(ck $T/180/E0v1)"
# 版 2
for a in A1 A2 A3 A4 C B; do both ${a}v2 $SV spec/$a.json '{"searchVersion":2}'; done
# 版 3（devC・devB・W-reg 2 組）
both Cv3 $SV spec/C.json '{"searchVersion":3}'
both Bv3 $SV spec/B.json '{"searchVersion":3}'
for sd in 9103 9104; do both W${sd}v3 $S/c131/saves/L2018_0531.json $S/c131/spec/final/W_L2018_0531_$sd.json '{"searchVersion":3}'; done
# 179 で始めた版 3（devC）を 20 試行で止め、180 で再開 → 179 で止めずに流したもの（Cv3）と同じか
rm -rf $T/Cx3; $N probe/e_run.js $H0 $SV $S/c132/spec/C_sv3.json $T/Cx3 part $R/Cx3_a.json 20 > $R/Cx3_a.log 2>&1; $N probe/e_run.js $H1 $SV $S/c132/spec/C_sv3.json $T/Cx3 resume $R/Cx3_b.json > $R/Cx3_b.log 2>&1
say "Cx3(179→180) $(node probe/ledger_cmp.js $T/179/Cv3 $T/Cx3) sha179full=$(ck $T/179/Cv3) shaResumed=$(ck $T/Cx3)"
# 版の無い campaign.json は版 1：180 の版 1 の A2 を 3 試行で止め、campaign.json の spec から searchVersion を消して再開 → 180 の版 1 で止めずに流したもの（A2v1）と同じか
rm -rf $T/Anv; $N probe/e_run.js $H1 $SV $S/c132/spec/A2_sv1.json $T/Anv part $R/Anv_a.json 3 > $R/Anv_a.log 2>&1
node -e 'const f=process.argv[1],fs=require("fs");const j=JSON.parse(fs.readFileSync(f,"utf8"));delete j.spec.searchVersion;fs.writeFileSync(f,JSON.stringify(j));' $T/Anv/campaign.json
$N probe/e_run.js $H1 $SV $S/c132/spec/A2_sv1.json $T/Anv resume $R/Anv_b.json > $R/Anv_b.log 2>&1
say "noVersion(=v1) $(node probe/ledger_cmp.js $T/180/A2v1 $T/Anv) shaV1=$(ck $T/180/A2v1) shaNoVer=$(ck $T/Anv)"
# BAD_ARGS
rm -rf $T/ba; mkdir -p $T/ba; $N $S/c132/probe/badargs.js $H1 $SV spec/A2.json $T/ba $R/badargs.json > $R/badargs.log 2>&1; say "badargs $(node -e 'console.log(require(process.argv[1]).pass)' $R/badargs.json)"
# CMD-15
say "CMD15 html=$(sha256sum $S/out/dot-npb.O57zk2.html | cut -c1-16)"
for f in engine.js headless-api.js headless-trial.js headless-live.js headless-env.js pdb.js; do say "CMD15 same-file $f $(cmp -s $H1/$f $H0/$f && echo SAME || echo DIFF)"; done
for k in C B; do rm -rf $T/cm$k; copier $T/cm$k $R/cm$k.json cm$k; CP=$!; $N probe/run.js $H1 $SV spec/$k.json $T/cm$k $R/cm$k.json '{"searchVersion":4}' > $R/cm$k.log 2>&1; sleep 3; kill $CP 2>/dev/null
  node probe/cm15.js $T/cm$k $R/cm15_$k.json $CK/cm${k}_state-*.json.gz > /dev/null 2>&1; say "CMD15 cm15 G $k $(head -c 200 $R/cm15_$k.json | tr '\n' ' ')"; done
$N $S/work/mem/t/m8.js $H1 $S/work/mem/saves/big.json $R/m8_180.json > $R/m8_180.log 2>&1; say "CMD15 m8 $(tail -c 300 $R/m8_180.log | tr '\n' ' ')"
node --max-old-space-size=2096 $S/harness/same_hl.js $H1 $H0 > $R/same_hl.log 2>&1; say "CMD15 same_hl $(tail -2 $R/same_hl.log | tr '\n' ' ')"
say "COMPAT_DONE"
