#!/bin/bash
# 2026-12-07 CI4 第1段.3：O57zd4・headless152m を作る（O57zd3 のモジュール＋直した tm_O53_99_zzci4a.js）。out/ci4c/ci4c_go.sh の写しで、版の名前・モジュールの場所・比べる版（O57zd3）だけを変えた。計画は work/ci4d/CI4_S1_3_PLAN.md。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; H=out/ci4d; mkdir -p $H
echo "build start $(date +%T)"
# モジュールは work/ci4b/mods_d3 と work/ci4d/mods_d4 で、tm_O53_99_zzci4a.js だけがちがうことを確かめる
python3 -I - work/ci4b/mods_d3 work/ci4d/mods_d4 <<'PY' || { echo "CI4D_ASSEMBLE_FAIL $(date +%T)"; exit 1; }
import sys, os, filecmp
a, b = sys.argv[1], sys.argv[2]; fa, fb = sorted(os.listdir(a)), sorted(os.listdir(b))
if fa != fb: print('files differ', set(fa) ^ set(fb)); sys.exit(1)
d = [f for f in fa if not filecmp.cmp(os.path.join(a, f), os.path.join(b, f), shallow=False)]
print('modules', len(fa), 'changed', d); sys.exit(0 if d == ['tm_O53_99_zzci4a.js'] else 1)
PY
TPL=headless147 bash work/ci4/rbc.sh O57zd4 work/ci4d/mods_d4 headless152m || { echo "CI4D_BUILD_FAIL $(date +%T)"; exit 1; }
grep -E "refused|WARNING" work/ci4/build_O57zd4.log && { echo "CI4D_BUILD_WARN"; exit 1; }
nice -n 10 diff out/dot-npb.O57zd3.html out/dot-npb.O57zd4.html > $H/diff_O57zd3_O57zd4.diff; echo "EXIT diff_html $? lines=$(grep -c '^[<>]' $H/diff_O57zd3_O57zd4.diff) del=$(grep -c '^<' $H/diff_O57zd3_O57zd4.diff) add=$(grep -c '^>' $H/diff_O57zd3_O57zd4.diff)"
# 差の行が、前のモジュールと直したモジュールの行だけかを確かめる
python3 -I - $H/diff_O57zd3_O57zd4.diff work/ci4b/mods_d3/tm_O53_99_zzci4a.js work/ci4d/mods_d4/tm_O53_99_zzci4a.js <<'PY'
import sys
L = open(sys.argv[1], encoding='utf-8').read().split('\n'); old = set(open(sys.argv[2], encoding='utf-8').read().split('\n')); new = set(open(sys.argv[3], encoding='utf-8').read().split('\n'))
dl = [x[2:] for x in L if x.startswith('< ')]; al = [x[2:] for x in L if x.startswith('> ')]
bad = [x for x in dl if x.strip() and x not in old] + [x for x in al if x.strip() and x not in new]
print('deleted', len(dl), 'added', len(al), 'not_from_module', len(bad))
for x in bad[:10]: print('  EXTRA', x[:160])
PY
python3 -I work/ci4b/factmap.py out/dot-npb.O57zd4.html work/ci4d/mods_d4/tm_O53_99_zzci4a.js > $H/t2/factmap_O57zd4.txt 2>&1; echo "EXIT factmap $?"; tail -1 $H/t2/factmap_O57zd4.txt
grep -o "\"output_sha256\": \"[a-f0-9]*\"" root90/var/O57zd4/out/manifest.O53.json 2>/dev/null
echo "CI4D_BUILD_DONE $(date +%T)"
