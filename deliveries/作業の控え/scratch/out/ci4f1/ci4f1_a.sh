#!/bin/bash
# CI4 第2段.2c-1（O57ze6・headless152s）：ヘッドレスの列。計画 H-T2 と回帰 H-T13（fix2・memo）。ci4e5_a.sh の写しから変えた。書いた時刻はファイルの保存の時刻を見ること。
#   H-T2：same_hl（152s と 152r）、ci4_quick を 152s で回して 152r の出力（out/ci4e5/a/quick.json）と qcmp22.py で比べる、ci4_own2 を 152s で回して getOwnSignHistory の答え
#   （G-T6a の値と、G-T10b の liveStart の前の答えのハッシュ h0）を 152r の出力（out/ci4e5/a/own2_152r.json）と比べる。
#   H-T13：ci4_fix2・ci4_memo を 152s で回し、152r の出力と合否を比べる（memo_152r が無ければ待つ）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4f1/a; mkdir -p $H; SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; E5=$S/out/ci4e5/a
node inputs_protect.js check > $H/inputs_a.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|SAME-ALL|PASS|FAIL|UNVERIFIED|CI4_OWN2_DONE' | tail -1 | cut -c1-200; }
cmpst() { python3 -I -c "
import json,sys
from collections import Counter
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
A={c['id']:c['st'] for c in a['checks']};B={c['id']:c['st'] for c in b['checks']}
print('152r',dict(Counter(A.values())),'152s',dict(Counter(B.values())))
d=[(k,A.get(k),B.get(k)) for k in sorted(set(A)|set(B)) if A.get(k)!=B.get(k)]
print('合否がちがう',len(d)); [print(' ',x) for x in d]
" "$@"; }
run hl same_hl 5400 node /home/user/fastapi/.claude/skills/dot-npb-design/scripts/same_hl.js ../headless152s ../headless152r
run hl quick 3600 node ci4_quick.js ../headless152s $SV $H/quick.json
python3 -I $S/work/ci4e/t22/qcmp22.py $E5/quick.json $H/quick.json > $H/qcmp22.txt 2>&1; echo "EXIT qcmp22 $?"; tail -1 $H/qcmp22.txt
run hl own2_152s 3600 node ci4_own2.js ../headless152s $H/own2_152s.json --save $ST --games 2 --seed 31
python3 -I -c "
import json,sys
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
g=lambda d,i: next((c for c in d['checks'] if c['id']==i),None)
r=[]
for i,k in [('G-T6a',None),('G-T10b','h0')]:
    x,y=g(a,i),g(b,i); vx=x and (x['v'] if k is None else x['v'].get(k)); vy=y and (y['v'] if k is None else y['v'].get(k))
    r.append((i,k,vx==vy)); print(i,k or 'v','same' if vx==vy else 'DIFF', json.dumps(vy,ensure_ascii=False)[:200])
print('H-T2(c)', 'PASS' if all(z for _,_,z in r) else 'FAIL')
" $E5/own2_152r.json $H/own2_152s.json > $H/own2_cmp.txt 2>&1; echo "EXIT own2_cmp $?"; cat $H/own2_cmp.txt | cut -c1-240
cmpst $E5/own2_152r.json $H/own2_152s.json > $H/own2_st_cmp.txt 2>&1; head -2 $H/own2_st_cmp.txt
run hl fix2_152s 3600 node ci4_fix2.js ../headless152s $SV $H/fix2_152s.json
cmpst $E5/fix2_152r.json $H/fix2_152s.json > $H/fix2_cmp.txt 2>&1; echo "EXIT fix2_cmp $?"; head -2 $H/fix2_cmp.txt
run hl memo_152s 3600 node ci4_memo.js ../headless152s $H/memo_152s.json --save $SV
for i in $(seq 1 240); do [ -s $E5/memo_152r.json ] && grep -q '"checks"' $E5/memo_152r.json && break; sleep 30; done
[ -s $E5/memo_152r.json ] && { cmpst $E5/memo_152r.json $H/memo_152s.json > $H/memo_cmp.txt 2>&1; echo "EXIT memo_cmp $?"; head -2 $H/memo_cmp.txt; } || echo "WAIT memo_152r なし"
echo "CI4F1_A_DONE $(date +%T)"
