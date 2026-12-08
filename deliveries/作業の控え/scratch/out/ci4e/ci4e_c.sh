#!/bin/bash
# CI4 第2段.1 D-T13（第1段.3 C-T3 の対策）：ci4_fix2.js を headless152n で回し、CI-267 の3つが PASS、ほかの項目の合否が ci4_fix（152n、列 a の fix_152n.json）と同じかを見る。
#   基準は work/ci4e/CI4_S2_PLAN.md の D-T13（走らせる前に決めた）。書いた時刻はファイルの保存の時刻を見ること。重い試験は heavy.sh の先着順。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4e/c; mkdir -p $H; SV=../work/ci4/in/real_2004_G_O57wa.json
node inputs_protect.js check > $H/inputs_c.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
echo "==> fix2_152n $(date +%T)"; bash heavy.sh hl timeout 3600 node ci4_fix2.js ../headless152n $SV $H/fix2_152n.json > $H/fix2_152n.log 2>&1; echo "EXIT fix2_152n $?"; grep -a '^SUMMARY' $H/fix2_152n.log
for i in $(seq 1 240); do [ -s $S/out/ci4e/a/fix_152n.json ] && break; sleep 30; done; [ -s $S/out/ci4e/a/fix_152n.json ] || echo "WAIT fix_152n.json なし"
python3 -I - $S/out/ci4e/a/fix_152n.json $H/fix2_152n.json > $H/fix2_cmp.txt 2>&1 <<'PY'
import json, sys
a, b = json.load(open(sys.argv[1], encoding='utf-8')), json.load(open(sys.argv[2], encoding='utf-8'))
A = {c['id']: c['st'] for c in a['checks']}; B = {c['id']: c['st'] for c in b['checks']}
new = ['C6-a CI-267 MANUAL', 'C6-a CI-267 forced・分ける', 'C6-a CI-267 forced・分けない']
for k in new: print(k, B.get(k), json.dumps(next((c['v'] for c in b['checks'] if c['id'] == k), None), ensure_ascii=False)[:300])
others = [k for k in A if k != 'C6-a CI-267']
diff = [(k, A[k], B.get(k)) for k in others if A[k] != B.get(k)]
print('ci4_fix の合否', a['summary'], '／ci4_fix2 の合否', b['summary'])
print('CI-267 のほかで合否がちがう項目:', diff or 'なし', '／ci4_fix2 だけの項目:', [k for k in B if k not in A])
ok = all(B.get(k) == 'PASS' for k in new) and not diff and set(B) - set(A) == set(new)
print('D-T13', 'PASS' if ok else 'FAIL')
PY
echo "EXIT fix2_cmp $?"; tail -1 $H/fix2_cmp.txt
echo "CI4E_C_DONE $(date +%T)"
