#!/bin/bash
# 納品130b 判定の試験・列 4（最終の版 headless176g）：CMB-05 → CMB-07/10（版 2 の A1〜A4・C・B）→ CMB-06（C の中断・再開 3 点以上）→ CMB-09 → CMB-08（3,000 試行・ヒープ 1024）
# 列 1〜3 は q10.sh で CMB-01〜04（res12/mainq.txt）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; HD=$S/headless176g; H7=$S/headless175
cd $S/camp; mkdir -p res12 t12 ck12; LOG=res12/L4.log; SV=saves/T2000_0430.json; N="node --expose-gc --max-old-space-size=2096"
say() { echo "$(date -u +%H:%M:%S) $*" >> $LOG; }
ck() { node -e 'try{console.log(require(process.argv[1]).ckpt.sha256.slice(0,16))}catch(e){console.log("none")}' $S/camp/$1/campaign.json; }
copier() { ( while [ ! -f "$2" ]; do for f in $1/state-*.json.gz; do [ -f "$f" ] && cp -n $f ck12/$3_$(basename $f) 2>/dev/null; done; sleep 2; done; for f in $1/state-*.json.gz; do [ -f "$f" ] && cp -n $f ck12/$3_$(basename $f) 2>/dev/null; done ) & }
say "start code=$(sha256sum $HD/headless-campaign.js | cut -c1-16)"
# ---- CMB-05 (a)：searchVersion:1 は 130a（res9・t9）と同じか
for a in A1 A2 A3 A4 C; do rm -rf t12/${a}v1; $N probe/run.js $HD $SV spec/$a.json t12/${a}v1 res12/${a}v1.json '{"searchVersion":1}' > res12/${a}v1.log 2>&1; say "CMB05 $a v1 $(tail -c 220 res12/${a}v1.log | tr '\n' ' ')"; done
rm -rf t12/E0v1; $N probe/e_run.js $HD $SV spec/E_sv1.json t12/E0v1 full res12/E0v1.json > res12/E0v1.log 2>&1; say "CMB05 E0 v1 $(tail -1 res12/E0v1.log)"
for a in A1 A2 A3 A4 C E0; do say "CMB05 cmp $a $(node probe/ledger_cmp.js t9/$a t12/${a}v1) sha9=$(ck t9/$a) sha11=$(ck t12/${a}v1)"; done
# ---- CMB-05 (b)：130a（headless175）で C を 300 試行で止め、130b で再開 → 130a の続けた走りと同じか
rm -rf t12/Cx; $N probe/e_run.js $H7 $SV spec/C.json t12/Cx part res12/Cx_a.json 300 > res12/Cx_a.log 2>&1; say "CMB05 Cx a(175) $(tail -1 res12/Cx_a.log)"
$N probe/e_run.js $HD $SV spec/C.json t12/Cx resume res12/Cx_b.json > res12/Cx_b.log 2>&1; say "CMB05 Cx b(176g) $(tail -1 res12/Cx_b.log)"
say "CMB05 cmp Cx $(node probe/ledger_cmp.js t9/C t12/Cx) sha9=$(ck t9/C) sha11=$(ck t12/Cx)"
# ---- CMB-07・CMB-10：版 2（指定なし＝新しいキャンペーンは 2）
for a in A1 A2 A3 A4; do rm -rf t12/$a; $N probe/run.js $HD $SV spec/$a.json t12/$a res12/$a.json > res12/$a.log 2>&1; say "CMB07 $a $(tail -c 260 res12/$a.log | tr '\n' ' ')"; done
rm -rf t12/C; copier t12/C res12/C.json C; CPID=$!; $N probe/run.js $HD $SV spec/C.json t12/C res12/C.json > res12/C.log 2>&1; say "CMB07 C $(tail -c 300 res12/C.log | tr '\n' ' ')"; sleep 3; kill $CPID 2>/dev/null
# ---- CMB-06：C の中断・再開（振替の候補が残る試合の直後・探索の途中・試行の 1/4・1/2・3/4 から 3 点以上）
PTS=$(node probe/cp_points.js t12/C); TT=$(node -e 'console.log(require(process.argv[1]).used.tries)' $S/camp/t12/C/campaign.json); for q in 4 2; do PTS="$PTS q$q:0:0:$((TT / q))"; done; PTS="$PTS q34:0:0:$((TT * 3 / 4))"; say "CMB06 points $PTS (tries=$TT)"
for p in $PTS; do T=${p##*:}; [ -d t12/CP$T ] && continue; $N probe/e_run.js $HD $SV spec/C.json t12/CP$T part res12/CP${T}a.json $T > res12/CP${T}a.log 2>&1; $N probe/e_run.js $HD $SV spec/C.json t12/CP$T resume res12/CP${T}b.json > res12/CP${T}b.log 2>&1; say "CMB06 $p a=$(tail -1 res12/CP${T}a.log | cut -c1-160) b=$(tail -1 res12/CP${T}b.log)"; say "CMB06 cmp $T $(node probe/ledger_cmp.js t12/C t12/CP$T) shaC=$(ck t12/C) shaCP=$(ck t12/CP$T)"; done
rm -rf t12/B; copier t12/B res12/B.json B; CPID=$!; $N probe/run.js $HD $SV spec/B.json t12/B res12/B.json > res12/B.log 2>&1; say "CMB07 B $(tail -c 300 res12/B.log | tr '\n' ' ')"; sleep 3; kill $CPID 2>/dev/null
for k in C B; do say "CMB10 $k $(node -e 'const c=require(process.argv[1]);console.log("planMs="+Math.round(c.used.planMs)+" tries="+c.used.tries+" perTry="+(c.used.planMs/c.used.tries).toFixed(2)+"ms sv="+c.spec.searchVersion)' $S/camp/t12/$k/campaign.json)"; done
# ---- CMB-09：HTML・engine の sha（130a と同じ）・m8・same_hl（headless175 と）・cm15（版 2 の C・B）
say "CMB09 html=$(sha256sum $S/out/dot-npb.O57zk2.html | cut -c1-16) engine=$(sha256sum $HD/engine.js | cut -c1-16) engine175=$(sha256sum $H7/engine.js | cut -c1-16)"
for k in C B; do node probe/cm15.js t12/$k res12/cm15_$k.json ck12/${k}_state-*.json.gz > /dev/null 2>&1; say "CMB09 cm15 $k $(head -c 200 res12/cm15_$k.json | tr '\n' ' ')"; done
$N $S/work/mem/t/m8.js $HD $S/work/mem/saves/big.json res12/m8_176g.json > res12/m8_176g.log 2>&1; say "CMB09 m8 $(tail -c 300 res12/m8_176g.log | tr '\n' ' ')"
node --max-old-space-size=2096 $S/harness/same_hl.js $HD $H7 > res12/same_hl.log 2>&1; say "CMB09 same_hl $(tail -2 res12/same_hl.log | tr '\n' ' ')"
# ---- CMB-08：3,000 試行（D 型・種 777・ヒープ 1024）
rm -rf t12/D3k; node --expose-gc --max-old-space-size=1024 probe/dur3.js $HD $SV spec/D10k.json t12/D3k res12/D3k.json 3000 100 > res12/D3k.log 2>&1; say "CMB08 D3k $(tail -1 res12/D3k.log | cut -c1-400)"
say "L4_DONE"
