#!/bin/bash
# CI4 第2段.2c-1：球跡タブの写真・文字・印の四角・球数の値（計画 H-T4〜H-T10・H-T12）。書いた時刻はファイルの保存の時刻を見ること。
#   使い方：bash ci4f1_s.sh <版>（O57ze5＝比べる相手、O57ze6＝新しい版）。同じセーブ・同じ手順で撮る（第2段.2a の ci4e2_s.sh と同じ場面・同じ幅）。
#   写真の道具は work/ci4f/ci4f_c2shot{2,F,R}.js（第1段.3 の道具の写しに hook2.py で記録を足したもの）。
#   場面 A・B・C（縦 390・320・360）、D（縦 390・320）、F・G（縦 390・320）、H-T12 の縦 412 の場面 A・C。場面 D は対象の場面が撮れなかった幅だけ 3 回まで撮りなおす（撮れた回・撮れなかった回をすべて残す）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; B=$1; H=$S/out/ci4f1/s/$B; mkdir -p $H; W=$S/work/ci4f
ST=$S/out/r76/pq_state.json; SD=$S/out/ci4/k/c2d_state.json; Z=$S/out/dot-npb.$B.html
[ -f $Z ] || { echo "EXIT nohtml $Z"; exit 1; }; sha256sum $Z | cut -c1-16 > $H/html_sha.txt
mkdir -p $H/c2shot2 $H/c2shot2_360 $H/c2shot2_412 $H/c2shotF $H/c2shotD_try1
node inputs_protect.js check > $H/inputs_s.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $B $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT ${B}_$n $rc"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|DONE|ERR|^O57' | tail -2 | cut -c1-260; }
run browser c2shot2 4800 node $W/ci4f_c2shot2.js $Z $ST $H/c2shot2 $B with "" 390x844,320x640 2 400
run browser c2shot360 4800 node $W/ci4f_c2shot2.js $Z $ST $H/c2shot2_360 $B with "" 360x780 2 400
C2_SCENES=A,C run browser c2shot412 4800 node $W/ci4f_c2shot2.js $Z $ST $H/c2shot2_412 $B with "" 412x915 2 400
run browser c2shotF 4800 node $W/ci4f_c2shotF.js $Z $ST $H/c2shotF $B with "" 390x844,320x640 2 400
C2_SCENES=D C2_RELIEF=シコースキー,前田 C2_RINN=3 run browser c2shotD_try1 3600 node $W/ci4f_c2shotR.js $Z $SD $H/c2shotD_try1 $B with "" 390x844,320x640 2 400
for vp in 390x844 320x640; do
  python3 -I $S/out/ci4e2/dhit.py $H/c2shotD_try1/$B.json $vp > $H/dhit_${vp}_try1.txt 2>&1; rc=$?; cat $H/dhit_${vp}_try1.txt
  k=1; while [ $rc -ne 0 ] && [ $k -lt 3 ]; do k=$((k+1)); d=$H/c2shotD_${vp}_try$k; mkdir -p $d
    C2_SCENES=D C2_RELIEF=シコースキー,前田 C2_RINN=3 run browser c2shotD_${vp}_try$k 3600 node $W/ci4f_c2shotR.js $Z $SD $d $B with "" $vp 2 400
    python3 -I $S/out/ci4e2/dhit.py $d/$B.json $vp > $H/dhit_${vp}_try$k.txt 2>&1; rc=$?; cat $H/dhit_${vp}_try$k.txt; done
  [ $rc -eq 0 ] && echo "D $vp HIT try$k" || echo "D $vp MISS（3回）"
done
echo "CI4F1_S_DONE $B $(date +%T)"
