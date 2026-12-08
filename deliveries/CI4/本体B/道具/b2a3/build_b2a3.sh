#!/bin/bash
# CI4 本体B-2a-3 の組み立ての台本（計画 deliveries/CI4/本体B/CI4_BODY_B2a3_PLAN.md）。b2a2/build_b2a2.sh の写しから、土台と直しを変えた。書いた時刻はファイルの保存の時刻を見ること。
#  bash build_b2a3.sh b2a3 O57zh1 headless169 O57zg9 headless168
#     土台 O57zg9 の mods（work/ci4b2a2/mods_O57zg9）の写しの zzci4g を版3（道具/b2a3/tm_O53_99_zzci4g.js）に置きかえ、patch_b2a3_v.py で zzci4v・zzci4b の文を直す。
#     ヘッドレスは headless168 を雛形にする（patch_hl_b2a.js・patch_hl_b2a2.py は ALREADY で何もしない）。README に patch_hl_b2a3.py で書き足す。
#     T1 の確かめの値を out/ci4b2a3/build_<NAME>/t1_build.json に書く。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
K=/home/user/fastapi/deliveries/CI4/本体B/道具; D=$K/b2a3; D2=$K/b2a2; D1=$K/b2a/下書き
MODE=$1; NAME=$2; HD=$3; W=work/ci4b2a3; M=$W/mods_$NAME; O=out/ci4b2a3/build_$NAME; mkdir -p $O $W
echo "==> build_b2a3 $MODE $NAME $(date +%T)"
[ -e $HD ] && { echo "STOP $HD がもうある"; exit 1; }
[ -e out/dot-npb.$NAME.html ] && { echo "STOP out/dot-npb.$NAME.html がもうある"; exit 1; }
[ -e $M ] && { echo "STOP $M がもうある"; exit 1; }
if [ "$MODE" = b2a3 ]; then
  BN=$4; BHD=$5; BM=work/ci4b2a2/mods_$BN
  [ -d $BM ] || { echo "STOP 土台の mods $BM が無い"; exit 1; }
  cp -r $BM $M || exit 1
  cp $D/tm_O53_99_zzci4g.js $M/ || exit 1
  python3 -I $D/patch_b2a3_v.py $M || exit 1
  for f in $M/tm_O53_99_zzci4b.js $M/tm_O53_99_zzci4g.js $M/tm_O53_99_zzci4v.js; do node --check $f || exit 1; done; echo "SYNTAX OK"
  echo "-- 土台の mods との差"; diff -rq $BM $M
  TPL=$BHD bash work/ci4/rbc.sh $NAME $M $HD; rc=$?; echo "EXIT rbc $rc"; [ $rc -eq 0 ] || exit 1
  node $D1/patch_hl_b2a.js $HD || exit 1; python3 -I $D2/patch_hl_b2a2.py $HD || exit 1; python3 -I $D/patch_hl_b2a3.py $HD || exit 1; node --check $HD/headless-api.js || exit 1
  # T1 の確かめの値
  python3 -I - "$S" "$NAME" "$BN" "$HD" "$BHD" "$M" "$BM" "$O" "$rc" <<'PYEOF'
import json, os, re, subprocess, sys, hashlib
S, NAME, BN, HD, BHD, M, BM, O, rc = sys.argv[1:10]
os.chdir(S)
log = open(f'work/ci4/build_{NAME}.log', encoding='utf-8', errors='replace').read()
man = lambda n: json.load(open(f'root90/var/{n}/out/manifest.O53.json', encoding='utf-8'))
def files(a):
    out = {}
    for r, _, fs in os.walk(a):
        for f in fs:
            if f == '.ok': continue
            p = os.path.join(r, f); out[os.path.relpath(p, a)] = hashlib.sha256(open(p, 'rb').read()).hexdigest()
    return out
fm, fb = files(M), files(BM); fh, fbh = files(HD), files(BHD)
modDiff = sorted(k for k in set(fm) | set(fb) if fm.get(k) != fb.get(k))
hlDiff = sorted(k for k in set(fh) | set(fbh) if fh.get(k) != fbh.get(k))
# 包む関数：変えた・足したモジュールで「名前 = function／async function」と代入している名前（足した行だけ）
wrapped = set()
for k in modDiff:
    new = open(os.path.join(M, k), encoding='utf-8').read().split('\n')
    old = open(os.path.join(BM, k), encoding='utf-8').read().split('\n') if os.path.exists(os.path.join(BM, k)) else []
    olds = set(old)
    for ln in new:
        if ln in olds: continue
        for m in re.finditer(r'(?<![\w.])([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)?)\s*=\s*(?:async\s+)?function\b', ln):
            nm = m.group(1)
            if nm in ('const', 'let', 'var'): continue
            wrapped.add(nm)
# 足した行で宣言だけのもの（const x = function 等）を除く
decl = set()
for k in modDiff:
    for m in re.finditer(r'\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?function\b', open(os.path.join(M, k), encoding='utf-8').read()): decl.add(m.group(1))
wrapped -= decl
g = open(os.path.join(M, 'tm_O53_99_zzci4g.js'), encoding='utf-8').read()
code = '\n'.join(l for l in g.split('\n') if not l.lstrip().startswith('//'))
rng = re.findall(r'\bRND\s*\(|\bsRand\s*\(|\bduelRandom\s*\(|Math\.random|(?<![\w.])lg\.[a-z]', code)
o = {'name': NAME, 'base': BN, 'rbcExit': int(rc), 'refusedOrWarning': len(re.findall(r'refused|WARNING', log)),
     'guards': man(NAME).get('guards'), 'guardsBase': man(BN).get('guards'), 'moduleDiff': modDiff, 'headlessDiff': hlDiff,
     'wrapped': sorted(wrapped), 'rngGrep': len(rng), 'rngHits': rng[:10]}
json.dump(o, open(os.path.join(O, 't1_build.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('T1_BUILD', json.dumps({k: o[k] for k in ('rbcExit', 'refusedOrWarning', 'moduleDiff', 'headlessDiff', 'wrapped', 'rngGrep')}, ensure_ascii=False))
PYEOF
else echo "usage: b2a3"; exit 2; fi
diff out/dot-npb.$BN.html out/dot-npb.$NAME.html > $O/diff_html.diff; echo "html diff lines $(grep -c '^[<>]' $O/diff_html.diff)"
grep -o '"output_sha256": "[a-f0-9]*"' root90/var/$NAME/out/manifest.O53.json
echo "refused/WARNING $(grep -c 'refused\|WARNING' work/ci4/build_$NAME.log)"
for f in $(diff -rq $BM $M | awk '{print $2}' | xargs -n1 basename 2>/dev/null); do diff $BM/$f $M/$f > $O/mods_diff_$f.diff; done
diff $BHD/README.md $HD/README.md > $O/README_${BHD#headless}_${HD#headless}.diff; diff $BHD/headless-api.js $HD/headless-api.js > $O/headless-api_${BHD#headless}_${HD#headless}.diff
cp work/ci4/build_$NAME.log work/ci4/hlbuild_$NAME.log $O/ 2>/dev/null
echo "BUILD_B2A3_DONE $MODE $NAME $(date +%T)"
