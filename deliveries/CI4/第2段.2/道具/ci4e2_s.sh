#!/bin/bash
# CI4 第2段.2a（O57ze2）：球跡タブの写真と文字の列。計画の E-T4〜E-T7・E-T9。書いた時刻はファイルの保存の時刻を見ること。
#   写真の道具は第1段.3 の work/ci4d/*_txt.js（写真の前に球跡タブに描いた文字を *_txt.json に書き出す）。同じセーブ・同じ手順で、
#   場面 A・B・C（縦 390・320・360）、D（縦 390・320）、F・G（縦 390・320）を O57ze2 で撮る。比べる前の写真・文字は第1段.3 の O57zd4（out/ci4d/b）。
#   場面 D は時間で変わる（第1段.2 §2.5・第1段.3 §3.2）。対象の場面（最初のサインが投手・首振りあり）が撮れなかった幅だけ、同じ道具・同じ手順で 3 回まで撮りなおす。
#   撮れた回・撮れなかった回をすべて残す。基準は変えない。重い試験は heavy.sh の先着順。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4e2/s; mkdir -p $H; W=$S/work/ci4d
ST=$S/out/r76/pq_state.json; SD=$S/out/ci4/k/c2d_state.json; Z=$S/out/dot-npb.O57ze2.html
mkdir -p $H/c2shot2 $H/c2shot2_360 $H/c2shotF $H/c2shotD_try1
node inputs_protect.js check > $H/inputs_s.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|DONE|ERR|^O57' | tail -2 | cut -c1-260; }
run browser c2shot2_O57ze2 4800 node $W/ci4_c2shot2_txt.js $Z $ST $H/c2shot2 O57ze2 with "" 390x844,320x640 2 400
run browser c2shot360_O57ze2 4800 node $W/ci4_c2shot2_txt.js $Z $ST $H/c2shot2_360 O57ze2 with "" 360x780 2 400
run browser c2shotF_O57ze2 4800 node $W/ci4_c2shotF_txt.js $Z $ST $H/c2shotF O57ze2 with "" 390x844,320x640 2 400
C2_SCENES=D C2_RELIEF=シコースキー,前田 C2_RINN=3 run browser c2shotD_try1 3600 node $W/ci4_c2shotR_txt.js $Z $SD $H/c2shotD_try1 O57ze2 with "" 390x844,320x640 2 400
for vp in 390x844 320x640; do
  python3 -I $S/out/ci4e2/dhit.py $H/c2shotD_try1/O57ze2.json $vp > $H/dhit_${vp}_try1.txt 2>&1; rc=$?; cat $H/dhit_${vp}_try1.txt
  k=1; while [ $rc -ne 0 ] && [ $k -lt 3 ]; do k=$((k+1)); d=$H/c2shotD_${vp}_try$k; mkdir -p $d
    C2_SCENES=D C2_RELIEF=シコースキー,前田 C2_RINN=3 run browser c2shotD_${vp}_try$k 3600 node $W/ci4_c2shotR_txt.js $Z $SD $d O57ze2 with "" $vp 2 400
    python3 -I $S/out/ci4e2/dhit.py $d/O57ze2.json $vp > $H/dhit_${vp}_try$k.txt 2>&1; rc=$?; cat $H/dhit_${vp}_try$k.txt; done
  [ $rc -eq 0 ] && echo "D $vp HIT try$k" || echo "D $vp MISS（3回）"
done
# 文字の検査（E-T4〜E-T7）。場面 D は、対象の場面が撮れた回のフォルダを使う（撮れなければ1回目）
DD=""; for vp in 390x844 320x640; do best=$H/c2shotD_try1; for k in 1 2 3; do f=$H/dhit_${vp}_try$k.txt; [ -f $f ] && grep -q HIT $f && { [ $k -eq 1 ] && best=$H/c2shotD_try1 || best=$H/c2shotD_${vp}_try$k; }; done
  mkdir -p $H/D_use; cp $best/O57ze2_D_${vp}_* $H/D_use/ 2>/dev/null; python3 -I -c "
import json,sys
d=json.load(open(sys.argv[1],encoding='utf-8')); o=sys.argv[2]
try: cur=json.load(open(o,encoding='utf-8'))
except Exception: cur=dict(d, runs=[])
cur['runs']=[r for r in cur['runs'] if r.get('vp')!=sys.argv[3]]+[r for r in d['runs'] if r.get('vp')==sys.argv[3]]
json.dump(cur,open(o,'w',encoding='utf-8'),ensure_ascii=False)
" $best/O57ze2.json $H/D_use/O57ze2.json $vp; echo "D_use $vp ← $best"; done
B=$S/out/ci4d/b
python3 -I $S/work/ci4e/t22/ct22.py --new $H/c2shot2 $H/c2shot2_360 $H/D_use $H/c2shotF --old $B/c2shot2 $B/c2shot2_360 $B/c2shotD $B/c2shotF > $H/ct22.txt 2>&1; echo "EXIT ct22 $?"; grep -E "^E-T" $H/ct22.txt
echo "CI4E2_S_DONE $(date +%T)"
