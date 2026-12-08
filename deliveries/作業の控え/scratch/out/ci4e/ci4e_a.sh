#!/bin/bash
# CI4 第2段.1（O57ze1・headless152n）：ヘッドレスの列。計画 work/ci4e/CI4_S2_PLAN.md の D-T2(a)(b)(c)・D-T4〜D-T7。書いた時刻はファイルの保存の時刻を見ること。
#   D-T2(a) same_hl（152n と 152m）。D-T2(b) ci4_quick（セーブを読んだだけ）を 152n で回し、152m の出力（out/ci4d/a/quick.json）と audcmp2 で比べる。
#   D-T2(c)・D-T4〜D-T7 ci4_deep.js を 152n で。比べる元の数（O57zd4）として、同じ種・同じ入力で 152m でも回す。
#   回帰：ci4_fix（第1段の fixture）を 152n で回し、152m の合否（out/ci4d/a/fix_152m.json）と比べる。ci4_memo（メモ）を 152n で。重い試験は heavy.sh の先着順。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4e/a; mkdir -p $H; SV=../work/ci4/in/real_2004_G_O57wa.json
node inputs_protect.js check > $H/inputs_a.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|SAME-ALL|PASS|FAIL' | tail -1 | cut -c1-200; }
run hl deep_152n 3600 node ci4_deep.js ../headless152n $H/deep_152n.json --games 6 --seed 31
grep -aE "^(PASS|FAIL|INFO) " $H/deep_152n.log | sed 's/^\(\S* \S*\).*/\1/' | while read st id; do echo "$id $st"; done
run hl deep_152m 3600 node ci4_deep.js ../headless152m $H/deep_152m.json --games 6 --seed 31
python3 -I - $H/deep_152m.json $H/deep_152n.json > $H/deep_cmp.txt 2>&1 <<'PY'
import json, sys
m, n = json.load(open(sys.argv[1], encoding='utf-8')), json.load(open(sys.argv[2], encoding='utf-8'))
M = {c['id']: c for c in m['data']['audit']['checks']}; F = {c['id']: c for c in n['data']['auditOff']['checks']}; O = {c['id']: c for c in n['data']['audit']['checks']}
same_chk = all((M[k]['n'], M[k]['fail'], M[k]['skip']) == (F[k]['n'], F[k]['fail'], F[k]['skip']) for k in M)
mc = {c['cond']: c for c in m['data']['audit']['conds']}; nc = {c['cond']: c for c in n['data']['condsOnOff']}
same_cond = set(mc) == set(nc) and all((mc[k]['n'], mc[k]['fail'], mc[k]['skip']) == (nc[k]['n'], nc[k]['fail'], nc[k]['offSkip']) for k in mc)
sm, so = sum(c['skip'] for c in mc.values()), sum(c['skip'] for c in nc.values())
print('入力が同じ（記録の指紋）:', m['data']['fp']['on']['recent'] == n['data']['fp']['on']['recent'], m['data']['fp']['on']['save'] == n['data']['fp']['on']['save'])
print('152m の検査＝152n の切った検査（n・不合格・数えない）:', same_chk, '／条件ごと:', same_cond)
print('条件の検査の「決まらない」の理由の数：152m', M['cond']['skip'], '→ 152n', O['cond']['skip'], '／条件ごとの合計：152m', sm, '→ 152n', so)
ok = same_chk and same_cond and O['cond']['skip'] < M['cond']['skip'] and so < sm
print('D-T4z（O57zd4 より減る）', 'PASS' if ok else 'FAIL')
PY
echo "EXIT deep_cmp $?"; tail -1 $H/deep_cmp.txt
run hl same_hl 5400 node /home/user/fastapi/.claude/skills/dot-npb-design/scripts/same_hl.js ../headless152n ../headless152m
for i in $(seq 1 240); do [ -s $S/out/ci4d/a/quick.json ] && break; sleep 30; done; [ -s $S/out/ci4d/a/quick.json ] || echo "WAIT quick.json（152m）なし"
run hl quick 3600 node ci4_quick.js ../headless152n $SV $H/quick.json
python3 -I $S/work/ci4e/audcmp2.py $S/out/ci4d/a/quick.json $H/quick.json > $H/audcmp2.txt 2>&1; echo "EXIT audcmp2 $?"; tail -1 $H/audcmp2.txt
run hl fix_152n 3600 node ci4_fix.js ../headless152n $SV $H/fix_152n.json
python3 -I -c "
import json,sys
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
A={c['id']:c['st'] for c in a['checks']};B={c['id']:c['st'] for c in b['checks']}
from collections import Counter
print('152m',dict(Counter(A.values())),'152n',dict(Counter(B.values())))
d=[(k,A.get(k),B.get(k)) for k in sorted(set(A)|set(B)) if A.get(k)!=B.get(k)]
print('合否がちがう',len(d)); [print(' ',x) for x in d]
" $S/out/ci4d/a/fix_152m.json $H/fix_152n.json > $H/fix_cmp.txt 2>&1; echo "EXIT fix_cmp $?"; head -3 $H/fix_cmp.txt
run hl memo_152n 3600 node ci4_memo.js ../headless152n $H/memo_152n.json --save $SV
echo "CI4E_A_DONE $(date +%T)"
