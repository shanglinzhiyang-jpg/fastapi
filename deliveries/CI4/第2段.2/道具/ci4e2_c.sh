#!/bin/bash
# CI4 第2段.2a：分析タブの列。計画の E-T8（と元の検査 U-1a・ERR・D-T9）。書いた時刻はファイルの保存の時刻を見ること。
#   ci4_ui4.js（ci4_ui3.js の写し＋左の列の短い名前の検査）を、試合のあるセーブ（out/r76/pq_state.json）で自分の球団の試合を2日進めて、O57ze2 と O57ze1（比べる用）で回す。
#   P-1（欄を開く時間）は記録だけ（機械が混んでいるときの値。第2段.1 と同じ扱い）。重い試験は heavy.sh の先着順。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4e2/c; mkdir -p $H; ST=$S/out/r76/pq_state.json
node inputs_protect.js check > $H/inputs_c.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|DONE|ERR' | tail -2 | cut -c1-260; }
for v in O57ze2 O57ze1; do CI4_DAYS=2 run browser ui4_$v 7200 node ci4_ui4.js $S/out/dot-npb.$v.html $ST $H/ui4_$v.json $H/shots_$v; grep -aE "^(PASS|FAIL|INFO) " $H/ui4_$v.log | cut -c1-200; done
echo "CI4E2_C_DONE $(date +%T)"
