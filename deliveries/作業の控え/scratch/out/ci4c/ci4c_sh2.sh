#!/bin/bash
# CI4 第1段.2 B-T5 の足し（O57zd3）：state_hash（6日、描く）を O57zd3 であと2回。書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。
#   わけ：1回目（out/ci4c/b/sh_O57zd3_d1.log）は状態の値・試合の乱数・誤りが O57zd1 と同じだったが、画面の乱数の回数の6日目が 36（O57zd1 の3回は 680・960・857）と少なかった。
#   O57zd1 は3回測っている（out/rl/b と out/rl/d の _2・_3）ので、O57zd3 も同じ数だけ測って、ばらつきを比べる（基準は変えない）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4c/b; ST=$S/out/r76/pq_state.json; Z=$S/out/dot-npb.O57zd3.html
for k in 2 3; do echo "==> sh_O57zd3_d1_$k $(date +%T)"; bash heavy.sh browser timeout 2400 node state_hash.js $Z $ST 6 1 > $H/sh_O57zd3_d1_$k.log 2>&1; echo "EXIT sh_O57zd3_d1_$k $?"; done
python3 -I -c "
import json,sys
def g(f):
    L=[l for l in open(f,encoding='utf-8',errors='replace') if l.startswith('{') and '\"hash\"' in l]
    j=json.loads(L[-1]); return j['hash'],j['simRandPerDay'],j['uiRandPerDay'],len(j['errors'])
for f in sys.argv[1:]: print(f.split('/out/')[1], *g(f))
" $S/out/rl/b/sh_O57zd1_d1.log $S/out/rl/d/sh_O57zd1_d1_2.log $S/out/rl/d/sh_O57zd1_d1_3.log $H/sh_O57zd3_d1.log $H/sh_O57zd3_d1_2.log $H/sh_O57zd3_d1_3.log | tee $H/sh_cmp3.txt
echo "CI4C_SH2_DONE $(date +%T)"
