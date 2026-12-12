#!/bin/bash
# 納品130b 判定の試験・列 4（最終の版 headless176k）：CMB-05 → CMB-07/10（版 2 の A1〜A4・C・B）→ CMB-06（C の中断・再開 3 点以上）→ CMB-09 → CMB-08（3,000 試行・ヒープ 1024）
# 列 1〜3 は q10.sh で CMB-01〜04（res14/mainq.txt）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; HD=$S/headless176k; H7=$S/headless175
cd $S/camp; mkdir -p res14 t14 ck14; LOG=res14/L4.log; SV=saves/T2000_0430.json; N="node --expose-gc --max-old-space-size=2096"
say() { echo "$(date -u +%H:%M:%S) $*" >> $LOG; }
ck() { node -e 'try{console.log(require(process.argv[1]).ckpt.sha256.slice(0,16))}catch(e){console.log("none")}' $S/camp/$1/campaign.json; }
copier() { ( while [ ! -f "$2" ]; do for f in $1/state-*.json.gz; do [ -f "$f" ] && cp -n $f ck14/$3_$(basename $f) 2>/dev/null; done; sleep 2; done; for f in $1/state-*.json.gz; do [ -f "$f" ] && cp -n $f ck14/$3_$(basename $f) 2>/dev/null; done ) & }
say "start code=$(sha256sum $HD/headless-campaign.js | cut -c1-16)"
# ---- CMB-05 (a)：searchVersion:1 は 130a（res9・t9）と同じか
for a in A1 A2 A3 A4 C; do rm -rf t14/${a}v1; $N probe/run.js $HD $SV spec/$a.json t14/${a}v1 res14/${a}v1.json '{"searchVersion":1}' > res14/${a}v1.log 2>&1; say "CMB05 $a v1 $(tail -c 220 res14/${a}v1.log | tr '\n' ' ')"; done
rm -rf t14/E0v1; $N probe/e_run.js $HD $SV spec/E_sv1.json t14/E0v1 full res14/E0v1.json > res14/E0v1.log 2>&1; say "CMB05 E0 v1 $(tail -1 res14/E0v1.log)"
for a in A1 A2 A3 A4 C E0; do say "CMB05 cmp $a $(node probe/ledger_cmp.js t9/$a t14/${a}v1) sha9=$(ck t9/$a) sha14=$(ck t14/${a}v1)"; done
# ---- CMB-05 (b)：130a（headless175）で C を 300 試行で止め、130b で再開 → 130a の続けた走りと同じか
rm -rf t14/Cx; $N probe/e_run.js $H7 $SV spec/C.json t14/Cx part res14/Cx_a.json 300 > res14/Cx_a.log 2>&1; say "CMB05 Cx a(175) $(tail -1 res14/Cx_a.log)"
$N probe/e_run.js $HD $SV spec/C.json t14/Cx resume res14/Cx_b.json > res14/Cx_b.log 2>&1; say "CMB05 Cx b(176k) $(tail -1 res14/Cx_b.log)"
say "CMB05 cmp Cx $(node probe/ledger_cmp.js t9/C t14/Cx) sha9=$(ck t9/C) sha14=$(ck t14/Cx)"
# ---- CMB-07・CMB-10：版 2（指定なし＝新しいキャンペーンは 2）
for a in A1 A2 A3 A4; do rm -rf t14/$a; $N probe/run.js $HD $SV spec/$a.json t14/$a res14/$a.json > res14/$a.log 2>&1; say "CMB07 $a $(tail -c 260 res14/$a.log | tr '\n' ' ')"; done
rm -rf t14/C; copier t14/C res14/C.json C; CPID=$!; $N probe/run.js $HD $SV spec/C.json t14/C res14/C.json > res14/C.log 2>&1; say "CMB07 C $(tail -c 300 res14/C.log | tr '\n' ' ')"; sleep 3; kill $CPID 2>/dev/null
# ---- CMB-06：C の中断・再開（振替の候補が残る試合の直後・探索の途中・試行の 1/4・1/2・3/4 から 3 点以上）
PTS=$(node probe/cp_points.js t14/C); TT=$(node -e 'console.log(require(process.argv[1]).used.tries)' $S/camp/t14/C/campaign.json); for q in 4 2; do PTS="$PTS q$q:0:0:$((TT / q))"; done; PTS="$PTS q34:0:0:$((TT * 3 / 4))"; say "CMB06 points $PTS (tries=$TT)"
for p in $PTS; do T=${p##*:}; [ -d t14/CP$T ] && continue; $N probe/e_run.js $HD $SV spec/C.json t14/CP$T part res14/CP${T}a.json $T > res14/CP${T}a.log 2>&1; $N probe/e_run.js $HD $SV spec/C.json t14/CP$T resume res14/CP${T}b.json > res14/CP${T}b.log 2>&1; say "CMB06 $p a=$(tail -1 res14/CP${T}a.log | cut -c1-160) b=$(tail -1 res14/CP${T}b.log)"; say "CMB06 cmp $T $(node probe/ledger_cmp.js t14/C t14/CP$T) shaC=$(ck t14/C) shaCP=$(ck t14/CP$T)"; done
rm -rf t14/B; copier t14/B res14/B.json B; CPID=$!; $N probe/run.js $HD $SV spec/B.json t14/B res14/B.json > res14/B.log 2>&1; say "CMB07 B $(tail -c 300 res14/B.log | tr '\n' ' ')"; sleep 3; kill $CPID 2>/dev/null
for k in C B; do say "CMB10 $k $(node -e 'const c=require(process.argv[1]);console.log("planMs="+Math.round(c.used.planMs)+" tries="+c.used.tries+" perTry="+(c.used.planMs/c.used.tries).toFixed(2)+"ms sv="+c.spec.searchVersion)' $S/camp/t14/$k/campaign.json)"; done
# ---- CMB-09：HTML・engine の sha（130a と同じ）・m8・same_hl（headless175 と）・cm15（版 2 の C・B）
say "CMB09 html=$(sha256sum $S/out/dot-npb.O57zk2.html | cut -c1-16) engine=$(sha256sum $HD/engine.js | cut -c1-16) engine175=$(sha256sum $H7/engine.js | cut -c1-16)"
for k in C B; do node probe/cm15.js t14/$k res14/cm15_$k.json ck14/${k}_state-*.json.gz > /dev/null 2>&1; say "CMB09 cm15 $k $(head -c 200 res14/cm15_$k.json | tr '\n' ' ')"; done
$N $S/work/mem/t/m8.js $HD $S/work/mem/saves/big.json res14/m8_176k.json > res14/m8_176k.log 2>&1; say "CMB09 m8 $(tail -c 300 res14/m8_176k.log | tr '\n' ' ')"
node --max-old-space-size=2096 $S/harness/same_hl.js $HD $H7 > res14/same_hl.log 2>&1; say "CMB09 same_hl $(tail -2 res14/same_hl.log | tr '\n' ' ')"
# ---- CMB-08：3,000 試行（D 型・種 777・ヒープ 1024）
rm -rf t14/D3k; node --expose-gc --max-old-space-size=1024 probe/dur3.js $HD $SV spec/D10k.json t14/D3k res14/D3k.json 3000 100 > res14/D3k.log 2>&1; say "CMB08 D3k $(tail -1 res14/D3k.log | cut -c1-400)"
say "L4_DONE"
