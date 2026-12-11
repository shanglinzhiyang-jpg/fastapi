# 納品129 ヘッドレスのメモリ：直した版の試験（順に1つずつ）。結果は r1/
cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/mem
until [ -f r1/m9m6.done ]; do sleep 10; done
P="node --expose-gc --max-old-space-size=2096 t/probe.js"
P1="node --expose-gc --max-old-space-size=1024 t/probe.js"
B=saves/big.json; OLD=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/headless173s; NEW=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/headless173t
log() { echo "$(date +%T) $*" >> r1/run_all.log; }
log start
# M1 写し・復元の費用（前後を2回ずつ交互に）
for k in 1 2; do $P $OLD $B snap 10 r1/m1_old_$k.json; $P $NEW $B snap 10 r1/m1_new_$k.json; done
for c in ext utf8 deflate; do $P $NEW $B snap 10 r1/m1_new_$c.json compact=$c; done
log M1
# M4
node --expose-gc --max-old-space-size=2096 t/m4.js $NEW $B trial r1/m4_trial.json > /dev/null 2>&1
node --expose-gc --max-old-space-size=2096 t/m4.js $OLD $B logs r1/m4_logs_old.json > /dev/null 2>&1
node --expose-gc --max-old-space-size=2096 t/m4.js $NEW $B logs r1/m4_logs_new.json > /dev/null 2>&1
log M4
# M10 性能（前：もれない書き方＝再試行の間にイベントループへもどす／後：同期のループ）ABBA
$P $OLD $B direct 50 r1/m10_old_1.json every=50 yield=1
$P $NEW $B direct 50 r1/m10_new_1.json every=50
$P $NEW $B api 50 r1/m10_api_1.json every=50
$P $NEW $B api 50 r1/m10_api_2.json every=50
$P $NEW $B direct 50 r1/m10_new_2.json every=50
$P $OLD $B direct 50 r1/m10_old_2.json every=50 yield=1
log M10
# M5 記録のたまり（物理 shadow・CI4 shadow・ログをメモリ）同期のループ 100回：今までの書き方と新しい命令
$P $NEW $B direct 100 r1/m5_direct.json every=10 logs=mem phys=shadow ci4=shadow
$P $NEW $B api 100 r1/m5_api.json every=10 logs=mem phys=shadow ci4=shadow
log M5
# M2・M3 同期のループ 1000回（ヒープ上限 2096）
$P $NEW $B direct 1000 r1/m2_direct1000.json every=10
log M2
# M7 ヒープ上限 1024：直した版 1000回（今までの書き方・新しい命令）・直す前の版（どこで止まるか）
$P1 $NEW $B direct 1000 r1/m7_direct1000_1024.json every=10
$P1 $NEW $B api 1000 r1/m7_api1000_1024.json every=10 rng=fresh
$P1 $OLD $B direct 1000 r1/m7_old_1024.json every=10 > r1/m7_old_1024.out 2>&1; echo EXIT=$? >> r1/m7_old_1024.out
log M7a
# M7 ログをメモリ・2シーズン目の残りを進めてから 300回
$P $NEW $B api 300 r1/m7b_logs_300.json every=10 logs=mem pre=56 rng=fresh
log M7b
# M11 同梱の試験・1シーズン
node /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness/same_hl.js $NEW $OLD > r1/m11_same_hl.txt 2>&1
log M11a
echo DONE > r1/run_all.done
log done
