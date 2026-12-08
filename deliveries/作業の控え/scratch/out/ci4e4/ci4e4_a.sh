#!/bin/bash
# CI4 第2段.2b-2（O57ze4・headless152q）：ヘッドレスの列。計画 work/ci4e/CI4_S2_2b2_PLAN.md の G-T2・G-T4〜G-T13・回帰（ci4_fix2・ci4_memo）。ci4e3_a.sh の写しから変えた。書いた時刻はファイルの保存の時刻を見ること。
#   G-T4〜G-T10・G-T13：ci4_own2.js（pq_state.json から自分の球団の試合を2つ進めた状態。2.2b の F-T4 と同じ元）。G-T5d は、古いエンジン（headless152p）に新しい headless-api.js を置いた写し（oldeng）で。
#   G-T11・G-T12：ci4_own.js 版3（--keys cut）。G-T2(a) same_hl（152q と 152p）。G-T2(b) ci4_quick を 152q で回し、152p の出力（out/ci4e3/a/quick.json）と qcmp22.py で比べる（比べない欄は ms だけ）。
#   2.2a の P-1 の測りなおし（ci4e2_p1）が測っているあいだは、次の重い試験を始めない（測りなおしを混ませないため）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4e4/a; mkdir -p $H; SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json
node inputs_protect.js check > $H/inputs_a.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
p1gate() { local P=$S/out/ci4e2/ci4e2_p1.out; for i in $(seq 1 240); do if grep -q "==> ui" $P 2>/dev/null && ! grep -q CI4E2_P1_DONE $P 2>/dev/null; then sleep 30; else return; fi; done; }
run() { local cls=$1 n=$2 to=$3; shift 3; p1gate; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|SAME-ALL|PASS|FAIL|UNVERIFIED|CI4_OWN_DONE|CI4_OWN2_DONE' | tail -1 | cut -c1-200; }
run hl own2_152q 3600 node ci4_own2.js ../headless152q $H/own2_152q.json --save $ST --games 2 --seed 31
grep -aE '^(PASS|FAIL|UNVERIFIED|INFO) ' $H/own2_152q.log | cut -c1-160
rm -rf $S/out/ci4e4/oldeng; mkdir -p $S/out/ci4e4/oldeng; (cd $S/headless152p && tar cf - --exclude=.ok .) | (cd $S/out/ci4e4/oldeng && tar xf -); cp $S/headless152q/headless-api.js $S/headless152q/README.md $S/out/ci4e4/oldeng/
run hl own2_oldeng 3600 node ci4_own2.js $S/out/ci4e4/oldeng $H/own2_oldeng.json --save $ST --oldeng --seed 31
grep -aE '^(PASS|FAIL|UNVERIFIED|INFO) ' $H/own2_oldeng.log | cut -c1-160
run hl own_152q 3600 node ci4_own.js ../headless152q $H/own_152q.json --save $ST --games 2 --seed 31 --keys cut
grep -aE '^(PASS|FAIL|UNVERIFIED|INFO) ' $H/own_152q.log | cut -c1-160
run hl same_hl 5400 node /home/user/fastapi/.claude/skills/dot-npb-design/scripts/same_hl.js ../headless152q ../headless152p
run hl quick 3600 node ci4_quick.js ../headless152q $SV $H/quick.json
python3 -I $S/work/ci4e/t22/qcmp22.py $S/out/ci4e3/a/quick.json $H/quick.json > $H/qcmp22.txt 2>&1; echo "EXIT qcmp22 $?"; tail -1 $H/qcmp22.txt
run hl fix2_152q 3600 node ci4_fix2.js ../headless152q $SV $H/fix2_152q.json
python3 -I -c "
import json,sys
from collections import Counter
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
A={c['id']:c['st'] for c in a['checks']};B={c['id']:c['st'] for c in b['checks']}
print('152p',dict(Counter(A.values())),'152q',dict(Counter(B.values())))
d=[(k,A.get(k),B.get(k)) for k in sorted(set(A)|set(B)) if A.get(k)!=B.get(k)]
print('合否がちがう',len(d)); [print(' ',x) for x in d]
" $S/out/ci4e3/a/fix2_152p.json $H/fix2_152q.json > $H/fix2_cmp.txt 2>&1; echo "EXIT fix2_cmp $?"; head -2 $H/fix2_cmp.txt
run hl memo_152q 3600 node ci4_memo.js ../headless152q $H/memo_152q.json --save $SV
echo "CI4E4_A_DONE $(date +%T)"
