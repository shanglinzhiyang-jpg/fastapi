#!/bin/bash
# CI4 合わせ版 O57zg6：組み立てと試験 M-T1〜M-T5 の列（計画 deliveries/CI4/合わせ版_O57zg6/計画.md §2）。重い物は heavy.sh を通す。判定は m6_judge.py（試験の前に書いた）。
# 道具は前の版の物をそのまま使う：第3段.4 の unit_s34.js・s34_cache.js、本体B-1-3 の b13_pre.js、スキルの same_hl.js、harness の state_hash.js。
# M-T4 の headless160 の側は、本体B-1-3 の作る前の確かめ（out/ci4b13/pre/id_headless160_2004G_101.json。同じ道具・同じ入力）の出力を使う。
# 版2（試験の結果が出る前に直した）：組み立ては heavy.sh を通さずに回す（第3段.4・本体B-1-3 の組み立てと同じ。rbc.sh の中で nice -n 10）。版1 は組み立てを heavy.sh の hl に入れたが、
#   回帰の列 r115 の zh（bp7_years）と本体B-1-3 の列の hl が4つ先に待っていて、始まらなかった。重い試験はユーザーの指示の納品なので HEAVY_PRIO=1（heavy.sh の待ちの列の先頭）で回す（予算の数はそのまま守る）。
# 書いた時刻はファイルの保存の時刻を見ること。使い方：bash m6_lane.sh > $S/out/m6/m6_lane.out 2>&1
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/m6/t; mkdir -p $H
T=/home/user/fastapi/deliveries/CI4/合わせ版_O57zg6/道具; D3=/home/user/fastapi/deliveries/CI4/第3段/道具; TB=/home/user/fastapi/deliveries/CI4/本体B/道具/b13
K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts; ST=$S/out/r76/pq_state.json; Y2=$S/work/s32/in/s32_2y.json; CAP=$S/out/ci4b12/cal
trap 'echo "M6_LANE_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) others=[$(oth)]"; HEAVY_PRIO=1 bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SAME|^IDENT|^UNIT|^FAIL|"hash"|ERR|_DONE|STOP|EXIT|refused' | tail -4 | cut -c1-300; }
# M-T1：組み立て
echo "==> build $(date +%T)"; timeout 3600 bash $T/build_m6.sh > $H/build.log 2>&1; echo "EXIT build $? end=$(date +%T)"; grep -aE "BUILD|EXIT rbc|refused|DIFF_FILE|EXTRA_FILE|STOP|乱数" $H/build.log | tail -6 | cut -c1-200
[ -f $S/out/dot-npb.O57zg6.html ] && [ -f $S/headless165/engine.js ] || { echo "STOP 組み立てができていない"; exit 1; }
M6=$S/work/m6/mods_O57zg6; : > $H/compose.txt
{ cmp -s $M6/tm_O53_99_zplog.js $S/work/s34/mods_O57zg4/tm_O53_99_zplog.js && echo "CMP_ZPLOG_ZG4 same" || echo "CMP_ZPLOG_ZG4 DIFF"; } | tee -a $H/compose.txt
{ cmp -s $M6/tm_O53_99_zzci4b.js $S/work/ci4b12/mods_O57zg3/tm_O53_99_zzci4b.js && echo "CMP_ZZCI4B_ZG3 same" || echo "CMP_ZZCI4B_ZG3 DIFF"; } | tee -a $H/compose.txt
O=$S/out
python3 -I $T/m6_compose.py html_zg3_zg6~zg2_zg4 $O/dot-npb.O57zg3.html $O/dot-npb.O57zg6.html $O/dot-npb.O57zg2.html $O/dot-npb.O57zg4.html | tee -a $H/compose.txt
python3 -I $T/m6_compose.py html_zg4_zg6~zg2_zg3 $O/dot-npb.O57zg4.html $O/dot-npb.O57zg6.html $O/dot-npb.O57zg2.html $O/dot-npb.O57zg3.html | tee -a $H/compose.txt
python3 -I $T/m6_compose.py engine_160_165~157_162 $S/headless160/engine.js $S/headless165/engine.js $S/headless157/engine.js $S/headless162/engine.js | tee -a $H/compose.txt
python3 -I $T/m6_compose.py engine_162_165~157_160 $S/headless162/engine.js $S/headless165/engine.js $S/headless157/engine.js $S/headless160/engine.js | tee -a $H/compose.txt
# M-T3：キャッシュの直し
echo "==> unit $(date +%T)"; timeout 600 node $D3/unit_s34.js $M6/tm_O53_99_zplog.js > $H/unit_zg6.txt 2>&1; echo "EXIT unit $? end=$(date +%T)"; grep -aE '^UNIT_|^FAIL' $H/unit_zg6.txt | tail -3 | cut -c1-200
run hl cache_165 1800 node --expose-gc $D3/s34_cache.js ../headless165 $Y2 $H/cache_165.json
# M-T4：shadow の評価
run hl id_headless165_2004G_101 1800 node $TB/b13_pre.js ident ../headless165 $CAP/cap_2004G_101.jsonl.gz $H/id_headless165_2004G_101.json --n 200
node $TB/b13_pre.js cmp $S/out/ci4b13/pre/id_headless160_2004G_101.json $H/id_headless165_2004G_101.json > $H/idcmp.log 2>&1; echo "EXIT idcmp $?"; cut -c1-300 $H/idcmp.log
# M-T5：画面（state_hash）
for d in 1 0; do run browser sh_O57zg6_d$d 2400 node state_hash.js $S/out/dot-npb.O57zg6.html $ST 6 $d; done
# M-T2：ヘッドレスの一致（長いので最後）
run hl same_hl 5400 node $K/same_hl.js ../headless165 ../headless160
python3 -I $T/m6_judge.py > $H/m6_judge.txt 2>&1; echo "EXIT judge $?"; cat $H/m6_judge.txt | cut -c1-300
