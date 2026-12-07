#!/bin/bash
# 2026-12-07 O57zd3 の写し（ci4b_*.sh から版の名前・結果の場所 out/ci4c・モジュールの場所 mods_d3 だけを変えた）。O57zd2 の試験の途中で、B-8(a) の折り返しの続きを足した版（計画の §4）。書いた時刻はファイルの保存の時刻を見ること。
# CI4 第1段.2：O57zd3・headless152l を作り（O57zd1 のモジュール＋直した tm_O53_99_zzci4a.js）、O57zd1 との HTML の差を取る（B-T1）。
# 書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。計画は work/ci4b/CI4B_PLAN.md（基準は試験の前に決めた）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; H=out/ci4c; mkdir -p $H
echo "build start $(date +%T)"
# モジュールは work/rl/mods_d1 と work/ci4b/mods_d3 で、tm_O53_99_zzci4a.js だけがちがうことを確かめる
python3 -I - work/rl/mods_d1 work/ci4b/mods_d3 <<'PY' || { echo "CI4C_ASSEMBLE_FAIL $(date +%T)"; exit 1; }
import sys, os, filecmp
a, b = sys.argv[1], sys.argv[2]; fa, fb = sorted(os.listdir(a)), sorted(os.listdir(b))
if fa != fb: print('files differ', set(fa) ^ set(fb)); sys.exit(1)
d = [f for f in fa if not filecmp.cmp(os.path.join(a, f), os.path.join(b, f), shallow=False)]
print('modules', len(fa), 'changed', d); sys.exit(0 if d == ['tm_O53_99_zzci4a.js'] else 1)
PY
TPL=headless147 bash work/ci4/rbc.sh O57zd3 work/ci4b/mods_d3 headless152l || { echo "CI4C_BUILD_FAIL $(date +%T)"; exit 1; }
grep -E "refused|WARNING" work/ci4/build_O57zd3.log && { echo "CI4C_BUILD_WARN"; exit 1; }
nice -n 10 diff out/dot-npb.O57zd1.html out/dot-npb.O57zd3.html > $H/diff_O57zd1_O57zd3.diff; echo "EXIT diff_html $? lines=$(grep -c '^[<>]' $H/diff_O57zd1_O57zd3.diff) del=$(grep -c '^<' $H/diff_O57zd1_O57zd3.diff) add=$(grep -c '^>' $H/diff_O57zd1_O57zd3.diff)"
# 差の行が、前のモジュールと直したモジュールの行だけかを確かめる
python3 -I - $H/diff_O57zd1_O57zd3.diff work/rl/mods_d1/tm_O53_99_zzci4a.js work/ci4b/mods_d3/tm_O53_99_zzci4a.js <<'PY'
import sys
L = open(sys.argv[1], encoding='utf-8').read().split('\n'); old = set(open(sys.argv[2], encoding='utf-8').read().split('\n')); new = set(open(sys.argv[3], encoding='utf-8').read().split('\n'))
dl = [x[2:] for x in L if x.startswith('< ')]; al = [x[2:] for x in L if x.startswith('> ')]
bad = [x for x in dl if x.strip() and x not in old] + [x for x in al if x.strip() and x not in new]
print('deleted', len(dl), 'added', len(al), 'not_from_module', len(bad))
for x in bad[:10]: print('  EXTRA', x[:160])
PY
nice -n 10 diff out/dot-npb.O57zd2.html out/dot-npb.O57zd3.html > $H/diff_O57zd2_O57zd3.diff; echo "EXIT diff_zd2_zd3 $? lines=$(grep -c '^[<>]' $H/diff_O57zd2_O57zd3.diff)"; grep '^[<>]' $H/diff_O57zd2_O57zd3.diff | cut -c1-120
python3 -I work/ci4b/factmap.py out/dot-npb.O57zd3.html work/ci4b/mods_d3/tm_O53_99_zzci4a.js > $H/t2/factmap_O57zd3.txt 2>&1; echo "EXIT factmap $?"; tail -1 $H/t2/factmap_O57zd3.txt
grep -o "\"output_sha256\": \"[a-f0-9]*\"" root90/var/O57zd3/out/manifest.O53.json 2>/dev/null
echo "CI4C_BUILD_DONE $(date +%T)"
