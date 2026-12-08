#!/bin/bash
# 第3段.3・第3段.4 の画面の試験の回しなおし（結果を見たあと。基準は変えない）：s33_ui.js の捕手の段は、道具の書き間違いでいつも ok:false だった（s33_ui_fix.js の頭の注）。
# 直した道具 s33_ui_fix.js で、s33_b.sh・s34_b.sh と同じ版・同じセーブの画面の試験を回しなおす。測りの列（s33_b・s34_b）が終わってから始める（ブラウザの時間を測る試験とぶつけない）。
# 出力は out/s33/b2・out/s34/b2（もとの出力は消さない）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness
D3=/home/user/fastapi/deliveries/CI4/第3段/道具; IN=$S/work/s32/in; O=$S/out; H3=$O/s33/b2; H4=$O/s34/b2; mkdir -p $H3 $H4
trap 'echo "UIFIX_DONE $(date +%T)"' EXIT
w=0; until grep -q '^S33_B_DONE' $O/s33/s33_b.out 2>/dev/null && grep -q '^S34_B_DONE' $O/s34/s34_b.out 2>/dev/null; do sleep 60; w=$((w+1)); [ $w -gt 600 ] && { echo "UIFIX_WAIT_TIMEOUT $(date +%T)"; exit 1; }; done
echo "==> start $(date +%T)"
node inputs_protect.js check > $H3/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local H=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh browser timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^S33_|^ERR' | cut -c1-300; }
for B in O57zg2 O57zg1 O57zf4; do run $H3 ui_${B}_1y 2400 node $D3/s33_ui_fix.js $O/dot-npb.$B.html $IN/s32_1y.json $H3/ui_${B}_1y.json; done
for B in O57zg2 O57zg1; do run $H3 ui_${B}_2y 2400 node $D3/s33_ui_fix.js $O/dot-npb.$B.html $IN/s32_2y.json $H3/ui_${B}_2y.json; done
for y in 1y 2y; do run $H4 ui_O57zg4_$y 2400 node $D3/s33_ui_fix.js $O/dot-npb.O57zg4.html $IN/s32_$y.json $H4/ui_O57zg4_$y.json; done
