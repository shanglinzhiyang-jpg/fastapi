#!/bin/bash
# 直し版 RL1：state_hash の描く回で、画面の乱数の回数（uiRandPerDay）が前後でちがった（前 1,234・後 1,340）。
# uiRandPerDay は 1日ごとに 250 ミリ秒待つあいだの回数で、機械の混みぐあいで変わると見ている。同じ版を2回ずつ測りなおして、回ごとのばらつきを確かめる（合格の基準は変えない）。
# 書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/rl/d; mkdir -p $H; ST=$S/out/r76/pq_state.json
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; }
for k in 2 3; do for v in O57zc9 O57zd1; do run browser sh_${v}_d1_$k 2400 node state_hash.js $S/out/dot-npb.$v.html $ST 6 1; done; done
python3 -I - $S/out/rl/b/sh_O57zc9_d1.log $S/out/rl/b/sh_O57zd1_d1.log $H/sh_O57zc9_d1_2.log $H/sh_O57zd1_d1_2.log $H/sh_O57zc9_d1_3.log $H/sh_O57zd1_d1_3.log > $H/ui_var.txt <<'PY'
import json,sys
for f in sys.argv[1:]:
    try:
        L=[l for l in open(f,encoding='utf-8',errors='replace') if l.startswith('{') and '"hash"' in l]; j=json.loads(L[-1])
        print(f.split('/out/rl/')[1], j['hash'], sum(j['simRandPerDay']), j['uiRandPerDay'], 'sum', sum(j['uiRandPerDay']), 'errors', len(j['errors']))
    except Exception as e: print(f, 'ERR', e)
PY
cat $H/ui_var.txt; echo "RL_D_DONE $(date +%T)"
