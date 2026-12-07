#!/bin/bash
# CI4 第2段.2a（O57ze2・headless152o）：ヘッドレスの列。計画 work/ci4e/CI4_S2_2_PLAN.md の E-T2。書いた時刻はファイルの保存の時刻を見ること。
#   E-T2(a) same_hl（152o と 152n）。E-T2(b) ci4_quick を 152o で回し、152n の出力（out/ci4e/a/quick.json）と qcmp22.py で比べる（比べない欄は ms だけ）。
#   回帰：ci4_fix2（第2段.1 D-T13 の道具）を 152o で回し、152n の合否（out/ci4e/c/fix2_152n.json）と比べる。ci4_memo を 152o で。重い試験は heavy.sh の先着順。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4e2/a; mkdir -p $H; SV=../work/ci4/in/real_2004_G_O57wa.json
node inputs_protect.js check > $H/inputs_a.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|SAME-ALL|PASS|FAIL' | tail -1 | cut -c1-200; }
run hl same_hl 5400 node /home/user/fastapi/.claude/skills/dot-npb-design/scripts/same_hl.js ../headless152o ../headless152n
run hl quick 3600 node ci4_quick.js ../headless152o $SV $H/quick.json
python3 -I $S/work/ci4e/t22/qcmp22.py $S/out/ci4e/a/quick.json $H/quick.json > $H/qcmp22.txt 2>&1; echo "EXIT qcmp22 $?"; tail -1 $H/qcmp22.txt
run hl fix2_152o 3600 node ci4_fix2.js ../headless152o $SV $H/fix2_152o.json
python3 -I -c "
import json,sys
from collections import Counter
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
A={c['id']:c['st'] for c in a['checks']};B={c['id']:c['st'] for c in b['checks']}
print('152n',dict(Counter(A.values())),'152o',dict(Counter(B.values())))
d=[(k,A.get(k),B.get(k)) for k in sorted(set(A)|set(B)) if A.get(k)!=B.get(k)]
print('合否がちがう',len(d)); [print(' ',x) for x in d]
" $S/out/ci4e/c/fix2_152n.json $H/fix2_152o.json > $H/fix2_cmp.txt 2>&1; echo "EXIT fix2_cmp $?"; head -2 $H/fix2_cmp.txt
run hl memo_152o 3600 node ci4_memo.js ../headless152o $H/memo_152o.json --save $SV
echo "CI4E2_A_DONE $(date +%T)"
