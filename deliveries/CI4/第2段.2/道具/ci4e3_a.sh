#!/bin/bash
# CI4 第2段.2b（O57ze3・headless152p）：ヘッドレスの列。計画 work/ci4e/CI4_S2_2b_PLAN.md の F-T2・F-T4〜F-T11・回帰（ci4_fix2・ci4_memo）。書いた時刻はファイルの保存の時刻を見ること。
#   F-T2(a) same_hl（152p と 152o）。F-T2(b) ci4_quick を 152p で回し、152o の出力（out/ci4e2/a/quick.json）と qcmp22.py で比べる（比べない欄は ms だけ）。
#   F-T4〜F-T11：ci4_own.js（pq_state.json から自分の球団の試合を2つ進めた状態。2.2a の E-T8 と同じ元）。F-T11 の後半は、古いエンジン（headless152o）に新しい headless-api.js を置いた写し（oldeng）で。
#   2.2a の P-1 の測りなおし（ci4e2_p1）が測っているあいだは、次の重い試験を始めない（測りなおしを混ませないため）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4e3/a; mkdir -p $H; SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json
node inputs_protect.js check > $H/inputs_a.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
p1gate() { local P=$S/out/ci4e2/ci4e2_p1.out; for i in $(seq 1 240); do if grep -q "==> ui" $P 2>/dev/null && ! grep -q CI4E2_P1_DONE $P 2>/dev/null; then sleep 30; else return; fi; done; }
run() { local cls=$1 n=$2 to=$3; shift 3; p1gate; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|SAME-ALL|PASS|FAIL|UNVERIFIED|CI4_OWN_DONE' | tail -1 | cut -c1-200; }
run hl own_152p 3600 node ci4_own.js ../headless152p $H/own_152p.json --save $ST --games 2
grep -aE '^(PASS|FAIL|UNVERIFIED|INFO) ' $H/own_152p.log | cut -c1-160
rm -rf $S/out/ci4e3/oldeng; mkdir -p $S/out/ci4e3/oldeng; (cd $S/headless152o && tar cf - --exclude=.ok .) | (cd $S/out/ci4e3/oldeng && tar xf -); cp $S/headless152p/headless-api.js $S/headless152p/README.md $S/out/ci4e3/oldeng/
run hl own_oldeng 3600 node ci4_own.js $S/out/ci4e3/oldeng $H/own_oldeng.json --save $ST --oldeng
grep -aE '^(PASS|FAIL|UNVERIFIED|INFO) ' $H/own_oldeng.log | cut -c1-160
run hl same_hl 5400 node /home/user/fastapi/.claude/skills/dot-npb-design/scripts/same_hl.js ../headless152p ../headless152o
run hl quick 3600 node ci4_quick.js ../headless152p $SV $H/quick.json
python3 -I $S/work/ci4e/t22/qcmp22.py $S/out/ci4e2/a/quick.json $H/quick.json > $H/qcmp22.txt 2>&1; echo "EXIT qcmp22 $?"; tail -1 $H/qcmp22.txt
run hl fix2_152p 3600 node ci4_fix2.js ../headless152p $SV $H/fix2_152p.json
python3 -I -c "
import json,sys
from collections import Counter
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
A={c['id']:c['st'] for c in a['checks']};B={c['id']:c['st'] for c in b['checks']}
print('152o',dict(Counter(A.values())),'152p',dict(Counter(B.values())))
d=[(k,A.get(k),B.get(k)) for k in sorted(set(A)|set(B)) if A.get(k)!=B.get(k)]
print('合否がちがう',len(d)); [print(' ',x) for x in d]
" $S/out/ci4e2/a/fix2_152o.json $H/fix2_152p.json > $H/fix2_cmp.txt 2>&1; echo "EXIT fix2_cmp $?"; head -2 $H/fix2_cmp.txt
run hl memo_152p 3600 node ci4_memo.js ../headless152p $H/memo_152p.json --save $SV
echo "CI4E3_A_DONE $(date +%T)"
