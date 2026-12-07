#!/bin/bash
# CI4 第2段.2c-3（O57zf8）：ブラウザの列。計画 CI4_S2_2c3_PLAN.md の M-T4・M-T5（ci4k_ui9.js を O57zf7・O57zf8・O57zf7・O57zf8 → judge_c2.py・judge_c3.py）、M-T6（写真を並べる）、
#   M-T3（state_hash・canvas_qa を両方で）、M-T7 の real（両方）、M-T8（ci4_ui4.js の P-1 を3周。§4.2：1回目の中央で判定）。比べる相手は O57zf7。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4c3/b; mkdir -p $H; K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts; W=$S/work/ci4c3
SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json
trap 'echo "CI4C3_B_DONE $(date +%T)"' EXIT
# 本体A-4 のブラウザの列（性能の測りをふくむ）と修正28-2 の列が終わるまで待つ
for i in $(seq 1 720); do pgrep -f "ci4a4_b.sh|f282_lane.sh" > /dev/null || break; [ $i -eq 1 ] && echo "WAIT ci4a4_b/f282 $(date +%T)"; sleep 30; done
node inputs_protect.js check > $H/inputs_b.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T) others=[$(oth)]"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|SAME-ALL|DONE|ERR|^O57|^PASS|^FAIL' | tail -2 | cut -c1-260; }
# M-T4・M-T5
for k in 1 2; do for B in O57zf7 O57zf8; do CI4_DAYS=2 run browser ui9_${B}_$k 3600 node $S/work/ci4k/ci4k_ui9.js $S/out/dot-npb.$B.html $ST $H/ui9_${B}_$k.json $H/shots_${B}_$k; done; done
python3 -I $S/work/ci4k/judge_c2.py $H/ui9_O57zf7_1.json $H/ui9_O57zf8_1.json $H/ui9_O57zf7_2.json $H/ui9_O57zf8_2.json > $H/judge_c2.txt 2>&1; echo "EXIT judge_c2 $?"; grep -E '^(PASS|FAIL|判定)' $H/judge_c2.txt | cut -c1-200
python3 -I $W/judge_c3.py $H/ui9_O57zf7_1.json $H/ui9_O57zf8_1.json $H/ui9_O57zf7_2.json $H/ui9_O57zf8_2.json > $H/judge_c3.txt 2>&1; echo "EXIT judge_c3 $?"; grep -E '^M-T5|横に動く表の数' $H/judge_c3.txt | cut -c1-300
# M-T6
python3 -I $W/compose_c3.py $H/shots_O57zf7_1 $H/shots_O57zf8_1 $H/photos > $H/compose.log 2>&1; echo "EXIT compose $?"; tail -3 $H/compose.log
# M-T3
for B in O57zf7 O57zf8; do for d in 1 0; do run browser sh_${B}_d$d 2400 node state_hash.js $S/out/dot-npb.$B.html $ST 6 $d; done; done
for d in 1 0; do python3 -I -c "
import json,sys
def g(f):
    L=[l for l in open(f,encoding='utf-8',errors='replace') if l.startswith('{') and '\"hash\"' in l]
    j=json.loads(L[-1]); return (j['hash'],j['simRandPerDay'],j['uiRandPerDay'],len(j['errors']))
a=g(sys.argv[1]); b=g(sys.argv[2]); print('state_hash d'+sys.argv[3], 'hash・試合の乱数・誤り', 'same' if a[0]==b[0] and a[1]==b[1] and a[3]==b[3] else 'DIFF', '画面の乱数', 'same' if a[2]==b[2] else 'DIFF', a, b)
" $H/sh_O57zf7_d$d.log $H/sh_O57zf8_d$d.log $d; done | tee $H/sh_cmp.txt
for B in O57zf7 O57zf8; do run browser qa_$B 3600 node $K/canvas_qa.js $S/out/dot-npb.$B.html $ST $H/qa_$B --screens live,catcher,card --widths 390,360,320 --orient portrait --dpr 2; done
node $K/qa_diff.js $H/qa_O57zf7/report.json $H/qa_O57zf8/report.json > $H/qa_diff.log 2>&1; echo "EXIT qa_diff $?"; tail -5 $H/qa_diff.log
# M-T7（real）：ヘッドレスの列の quick を待つ
for i in $(seq 1 240); do [ -s $S/out/ci4c3/a/quick_154.json ] && break; sleep 30; done; [ -s $S/out/ci4c3/a/quick_154.json ] || echo "WAIT quick_154.json なし"
for B in O57zf7 O57zf8; do V=$([ $B = O57zf7 ] && echo 153 || echo 154); run browser real_$B 3600 node $S/work/ci4b/ci4_real2.js $S/out/dot-npb.$B.html $SV $S/out/ci4c3/a/quick_$V.json $H/real_$B.json; done
python3 -I -c "
import json,sys
from collections import Counter
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
A={c['id']:c['st'] for c in a['checks']};B={c['id']:c['st'] for c in b['checks']}
print('O57zf7',dict(Counter(A.values())),'O57zf8',dict(Counter(B.values())))
d=[(k,A.get(k),B.get(k)) for k in sorted(set(A)|set(B)) if A.get(k)!=B.get(k)]
print('合否がちがう',len(d)); [print(' ',x) for x in d]
" $H/real_O57zf7.json $H/real_O57zf8.json > $H/real_cmp.txt 2>&1; echo "EXIT real_cmp $?"; head -2 $H/real_cmp.txt
# M-T8
for k in 1 2 3; do for B in O57zf7 O57zf8; do CI4_DAYS=2 run browser ui4_${B}_$k 7200 node ci4_ui4.js $S/out/dot-npb.$B.html $ST $H/ui4_${B}_$k.json $H/shots_ui4_${B}_$k; done; done
python3 -I $W/p1_c3.py $H > $H/p1_cmp.txt 2>&1; echo "EXIT p1_cmp $?"; tail -2 $H/p1_cmp.txt
