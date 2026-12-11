# 納品129 ヘッドレスのメモリ：M12 の修正の版 headless173u の試験（順に1つずつ）。結果は r2/
cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/mem
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
P="node --expose-gc --max-old-space-size=2096 t/probe.js"; P1="node --expose-gc --max-old-space-size=1024 t/probe.js"
B=saves/big.json; OLD=$S/headless173s; MID=$S/headless173t; NEW=$S/headless173u
log() { echo "$(date +%T) $*" >> r2/run_all2.log; }
log start
# M12 (a) 前の状態が消えるか（4通り）・(b)(c) 結果が同じか
for m in load game shadow trial; do echo "headless173u $m: $(timeout 300 node --expose-gc --max-old-space-size=3000 t/snapdiag.js $NEW $B $m /dev/null 2>&1 | head -1)"; done > r2/m12a.txt
: > r2/m12b.txt; for m in legacy shadow; do for hd in $OLD $MID $NEW; do timeout 900 node --max-old-space-size=2096 t/m12.js $hd $B $m >> r2/m12b.txt 2>&1; done; done
log M12
# M9（前の版と同じ）・us の確かめ
: > r2/m9.txt; for m in legacy shadow; do timeout 1800 node --max-old-space-size=2096 t/m9.js $NEW $B $m >> r2/m9.txt 2>&1; done
: > r2/m9us.txt; timeout 900 node --max-old-space-size=2096 t/m9us.js $OLD $B r2/ci4_old_a.json >> r2/m9us.txt 2>&1; timeout 900 node --max-old-space-size=2096 t/m9us.js $OLD $B r2/ci4_old_b.json >> r2/m9us.txt 2>&1; timeout 900 node --max-old-space-size=2096 t/m9us.js $NEW $B r2/ci4_new.json >> r2/m9us.txt 2>&1
log M9
# M8
timeout 1800 node --expose-gc --max-old-space-size=2096 t/m8.js $NEW $B r2/m8.json > r2/m8.out 2>&1
log M8
# M1
for k in 1 2; do $P $OLD $B snap 10 r2/m1_old_$k.json; $P $NEW $B snap 10 r2/m1_new_$k.json; done
for c in ext utf8 deflate; do $P $NEW $B snap 10 r2/m1_new_$c.json compact=$c; done
log M1
# M4
node --expose-gc --max-old-space-size=2096 t/m4.js $NEW $B trial r2/m4_trial.json > /dev/null 2>&1
node --expose-gc --max-old-space-size=2096 t/m4.js $NEW $B trialwarm r2/m4_trialwarm.json > /dev/null 2>&1
node --expose-gc --max-old-space-size=2096 t/m4.js $NEW $B logs r2/m4_logs_new.json > /dev/null 2>&1
log M4
# M10 ABBA
$P $OLD $B direct 50 r2/m10_old_1.json every=50 yield=1
$P $NEW $B direct 50 r2/m10_new_1.json every=50
$P $NEW $B api 50 r2/m10_api_1.json every=50
$P $NEW $B api 50 r2/m10_api_2.json every=50
$P $NEW $B direct 50 r2/m10_new_2.json every=50
$P $OLD $B direct 50 r2/m10_old_2.json every=50 yield=1
log M10
# M5
$P $NEW $B direct 100 r2/m5_direct.json every=10 logs=mem phys=shadow ci4=shadow
$P $NEW $B api 100 r2/m5_api.json every=10 logs=mem phys=shadow ci4=shadow
log M5
# M2・M3
$P $NEW $B direct 1000 r2/m2_direct1000.json every=10
log M2
# M7a
$P1 $NEW $B direct 1000 r2/m7_direct1000_1024.json every=10
$P1 $NEW $B api 1000 r2/m7_api1000_1024.json every=10 rng=fresh
$P1 $OLD $B direct 1000 r2/m7_old_1024.json every=10 > r2/m7_old_1024.out 2>&1; echo EXIT=$? >> r2/m7_old_1024.out
log M7a
# M7b
$P $NEW $B api 300 r2/m7b_logs_300.json every=10 logs=mem pre=56 rng=fresh
log M7b
# M11
node $S/harness/same_hl.js $NEW $OLD > r2/m11_same_hl.txt 2>&1
timeout 3600 node --expose-gc --max-old-space-size=2096 t/m11.js $NEW G 611 r2/m11_season.json > r2/m11_season.out 2>&1
log M11
# 診断：同じプロセスで前後を交互に
node --expose-gc --max-old-space-size=3072 t/bench.js $OLD $NEW $B snap 30 r2/bench_snap.json > r2/bench_snap.out 2>&1
node --expose-gc --max-old-space-size=3072 t/bench.js $OLD $NEW $B retry 30 r2/bench_retry.json > r2/bench_retry.out 2>&1
log bench
echo DONE > r2/run_all2.done
log done
