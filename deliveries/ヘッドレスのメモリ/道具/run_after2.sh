# 納品129：run_all2 のあとに（診断と、releaseMemory を足したあとの M12・M9 のやり直し）。結果は r2/
cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/mem
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
P="node --expose-gc --max-old-space-size=2096 t/probe.js"
B=saves/big.json; OLD=$S/headless173s; NEW=$S/headless173u
log() { echo "$(date +%T) $*" >> r2/run_after2.log; }
until [ -f r2/run_all2.done ]; do sleep 20; done
log start
# M10 の診断：同じ書き方（毎回イベントループへもどす）で前後を比べる（ABBA）
$P $OLD $B direct 50 r2/m10d_old_1.json every=50 yield=1
$P $NEW $B direct 50 r2/m10d_new_1.json every=50 yield=1
$P $NEW $B direct 50 r2/m10d_new_2.json every=50 yield=1
$P $OLD $B direct 50 r2/m10d_old_2.json every=50 yield=1
log M10d
# releaseMemory を足した最終のファイルで M12・M9 をやり直す
for m in load game shadow trial; do echo "headless173u $m: $(timeout 300 node --expose-gc --max-old-space-size=3000 t/snapdiag.js $NEW $B $m /dev/null 2>&1 | head -1)"; done > r2/m12a_rerun.txt
: > r2/m12b_rerun.txt; for m in legacy shadow; do timeout 900 node --max-old-space-size=2096 t/m12.js $NEW $B $m >> r2/m12b_rerun.txt 2>&1; done
: > r2/m9_rerun.txt; timeout 1800 node --max-old-space-size=2096 t/m9.js $NEW $B legacy >> r2/m9_rerun.txt 2>&1
log M12M9
echo DONE > r2/run_after2.done
