#!/bin/bash
# CI4 本体B-1-2 の係数合わせの列（計画 deliveries/CI4/本体B/CI4_BODY_B12_PLAN.md §3）。
# 1) 試しの組み立て B12K1（hl_b12k1：式 L1〜L4、K＝B-1 の係数）で、校正の種4つ（2004 巨人 101・102、2011 日本ハム 101・102）の場面を書きなおす（4球に1球）。
# 2) 記録の数（rec）・場面の数（cap）・試合の状態のハッシュ（state）が B-1（out/ci4b1/cal の cap_*.log の CAL 行）と同じか確かめる。ちがえば係数合わせをせずに止める（計画：ちがえば止めて調べる）。
# 3) ci4_fit.js 版2 で係数を合わせる。はじめの値は B-1 の fit_K.json（--start）。最大4周。確かめの種はここでは回さない。
# 書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4b12/cal; mkdir -p $H
TB=/home/user/fastapi/deliveries/CI4/本体B/道具; C=$TB/ci4_cal.js; F=$TB/ci4_fit.js; B1=$S/out/ci4b1/cal
trap 'echo "B12CAL_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^CAL|^FIT|^CHECK|^V0|^START|ERR|_DONE' | tail -3 | cut -c1-260; }
for sd in 101 102; do run hl cap_2004G_$sd 5400 node $C ../hl_b12k1 $H/cal_2004G_$sd.json --team G --seed $sd --capture $H/cap_2004G_$sd.jsonl.gz --every 4; done
for sd in 101 102; do run hl cap_2011F_$sd 5400 node $C ../hl_b12k1 $H/cal_2011F_$sd.json --team F --year 2011 --seed $sd --capture $H/cap_2011F_$sd.jsonl.gz --every 4; done
# B-1 と同じ試合・同じ数か
python3 -I - "$B1" "$H" > $H/cap_cmp.txt 2>&1 <<'PY'
import sys, re
b1, h = sys.argv[1], sys.argv[2]; bad = 0
def cal(p):
    for l in open(p, encoding='utf-8', errors='replace'):
        if l.startswith('CAL '):
            t = l.split(); d = dict(zip(t[5::2], t[6::2])); return {k: d.get(k) for k in ('rec', 'cap', 'state')}
    return None
for c in ['2004G_101', '2004G_102', '2011F_101', '2011F_102']:
    a, b = cal(f'{b1}/cap_{c}.log'), cal(f'{h}/cap_{c}.log'); ok = a is not None and a == b; bad += not ok
    print('CAPCMP', c, 'B-1', a, 'B12K1', b, 'SAME' if ok else 'DIFF')
print('CAPCMP_ALL', 'SAME' if bad == 0 else f'DIFF {bad}')
PY
cat $H/cap_cmp.txt
grep -q "CAPCMP_ALL SAME" $H/cap_cmp.txt || { echo "STOP 場面の数か試合が B-1 とちがう（係数合わせをしない）"; exit 1; }
run hl fit 7200 node --max-old-space-size=6000 $F ../hl_b12k1 $H/fit.json $H/cap_2004G_101.jsonl.gz $H/cap_2004G_102.jsonl.gz $H/cap_2011F_101.jsonl.gz $H/cap_2011F_102.jsonl.gz --rounds 4 --start $B1/fit_K.json
