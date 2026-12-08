#!/bin/bash
# CI4 合わせ版 O57zg7（headless166）：組み立てと試験 M7-T1〜M7-T5 の列（計画 deliveries/CI4/合わせ版_O57zg7/計画.md §2）。合わせ版_O57zg6/道具/m6_lane.sh（版2）の写しで、
# 版の名前・比べる相手を変えた。重い物は heavy.sh を通す（組み立ては通さない。rbc.sh の中で nice -n 10）。判定は m7_judge.py（試験の前に書いた）。
# 道具は前の版の物をそのまま使う：第3段.4 の unit_s34.js・s34_cache.js、本体B-1-3 の b13_pre.js、スキルの same_hl.js、harness の state_hash.js、合わせ版_O57zg6 の m6_compose.py。
# M7-T4 の headless164 の側は、本体B-1-3 の作る前の確かめ（out/ci4b13/pre/id_headless164_2004G_101.json。同じ道具・同じ入力）の出力を使う。
# M7-T5 の O57zg5 の側は、本体B-1-3 のブラウザの列の出力（out/ci4b13/t/b/sh_O57zg5_d1.log・d0.log）を使う。
# B-1-3 の判定・審査が合格のあとで回す（計画 §0）。書いた時刻はファイルの保存の時刻を見ること。使い方：bash m7_lane.sh > $S/out/m7/m7_lane.out 2>&1（写しを回す）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/m7/t; mkdir -p $H
T=/home/user/fastapi/deliveries/CI4/合わせ版_O57zg7/道具; T6=/home/user/fastapi/deliveries/CI4/合わせ版_O57zg6/道具; D3=/home/user/fastapi/deliveries/CI4/第3段/道具; TB=/home/user/fastapi/deliveries/CI4/本体B/道具/b13
K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts; ST=$S/out/r76/pq_state.json; Y2=$S/work/s32/in/s32_2y.json; CAP=$S/out/ci4b12/cal
trap 'echo "M7_LANE_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) others=[$(oth)]"; HEAVY_PRIO=1 bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SAME|^IDENT|^UNIT|^FAIL|"hash"|ERR|_DONE|STOP|EXIT|refused' | tail -4 | cut -c1-300; }
# M7-T1：組み立て
echo "==> build $(date +%T)"; timeout 3600 bash $T/build_m7.sh > $H/build.log 2>&1; echo "EXIT build $? end=$(date +%T)"; grep -aE "BUILD|EXIT rbc|refused|DIFF_FILE|EXTRA_FILE|STOP|乱数" $H/build.log | tail -6 | cut -c1-200
[ -f $S/out/dot-npb.O57zg7.html ] && [ -f $S/headless166/engine.js ] || { echo "STOP 組み立てができていない"; exit 1; }
M7=$S/work/m7/mods_O57zg7; : > $H/compose.txt
{ cmp -s $M7/tm_O53_99_zplog.js $S/work/m6/mods_O57zg6/tm_O53_99_zplog.js && echo "CMP_ZPLOG_ZG6 same" || echo "CMP_ZPLOG_ZG6 DIFF"; } | tee -a $H/compose.txt
{ cmp -s $M7/tm_O53_99_zplog.js $S/work/s34/mods_O57zg4/tm_O53_99_zplog.js && echo "CMP_ZPLOG_ZG4 same" || echo "CMP_ZPLOG_ZG4 DIFF"; } | tee -a $H/compose.txt
{ cmp -s $M7/tm_O53_99_zzci4b.js $S/work/ci4b13/mods_O57zg5/tm_O53_99_zzci4b.js && echo "CMP_ZZCI4B_ZG5 same" || echo "CMP_ZZCI4B_ZG5 DIFF"; } | tee -a $H/compose.txt
O=$S/out
# 合わせの確かめ：O57zg7＝O57zg5（B-1-3）＋ zplog の直し。O57zg6＝O57zg3（B-1-2）＋ zplog の直し、O57zg5＝O57zg3＋ B-1-3 の zzci4b。
python3 -I $T6/m6_compose.py html_zg5_zg7~zg3_zg6 $O/dot-npb.O57zg5.html $O/dot-npb.O57zg7.html $O/dot-npb.O57zg3.html $O/dot-npb.O57zg6.html | tee -a $H/compose.txt
python3 -I $T6/m6_compose.py html_zg6_zg7~zg3_zg5 $O/dot-npb.O57zg6.html $O/dot-npb.O57zg7.html $O/dot-npb.O57zg3.html $O/dot-npb.O57zg5.html | tee -a $H/compose.txt
python3 -I $T6/m6_compose.py engine_164_166~160_165 $S/headless164/engine.js $S/headless166/engine.js $S/headless160/engine.js $S/headless165/engine.js | tee -a $H/compose.txt
python3 -I $T6/m6_compose.py engine_165_166~160_164 $S/headless165/engine.js $S/headless166/engine.js $S/headless160/engine.js $S/headless164/engine.js | tee -a $H/compose.txt
# M7-T3：キャッシュの直し
echo "==> unit $(date +%T)"; timeout 600 node $D3/unit_s34.js $M7/tm_O53_99_zplog.js > $H/unit_zg7.txt 2>&1; echo "EXIT unit $? end=$(date +%T)"; grep -aE '^UNIT_|^FAIL' $H/unit_zg7.txt | tail -3 | cut -c1-200
run hl cache_166 1800 node --expose-gc $D3/s34_cache.js ../headless166 $Y2 $H/cache_166.json
# M7-T4：shadow の評価
run hl id_headless166_2004G_101 1800 node $TB/b13_pre.js ident ../headless166 $CAP/cap_2004G_101.jsonl.gz $H/id_headless166_2004G_101.json --n 200
node $TB/b13_pre.js cmp $S/out/ci4b13/pre/id_headless164_2004G_101.json $H/id_headless166_2004G_101.json > $H/idcmp.log 2>&1; echo "EXIT idcmp $?"; cut -c1-300 $H/idcmp.log
# M7-T5：画面（state_hash）
for d in 1 0; do run browser sh_O57zg7_d$d 2400 node state_hash.js $S/out/dot-npb.O57zg7.html $ST 6 $d; done
# M7-T2：ヘッドレスの一致（長いので最後）
run hl same_hl 5400 node $K/same_hl.js ../headless166 ../headless164
python3 -I $T/m7_judge.py > $H/m7_judge.txt 2>&1; echo "EXIT judge $?"; cat $H/m7_judge.txt | cut -c1-300
