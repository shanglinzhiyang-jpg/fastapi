#!/bin/bash
# CI4 PRG2 PRG-0 の組み立ての台本（計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §10）。本体B/道具/b2a3/build_b2a3.sh の形を写した。書いた時刻はファイルの保存の時刻を見ること。
#  bash build_prg0.sh O57zh2 headless170 O57zh1 headless169
#     土台 O57zh1 の mods（work/ci4b2a3/mods_O57zh1）を写し、prg2_build.py で辞書のデータの区間を組み立てなおしてから patch_prg0.py を当てる
#     （zzci4a の2か所の差しかえ・tm_O37_10_alog.js の写しの一球の頁・zzci4r を足す）。ヘッドレスは headless169 を雛形にし、patch_hl_prg0.py で命令2つと README を足す。
#     P1 の確かめの値を out/prg2/build_<NAME>/p1_build.json に書く（凍結の区間の印・モジュールの差・包む関数・zzci4r の乱数とセーブの状態への書きこみの grep）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
P=/home/user/fastapi/deliveries/CI4/PRG2; D=$P/道具/prg0
NAME=$1; HD=$2; BN=$3; BHD=$4; W=work/prg0; M=$W/mods_$NAME; O=out/prg2/build_$NAME; BM=work/ci4b2a3/mods_$BN; mkdir -p $O $W
echo "==> build_prg0 $NAME $HD (土台 $BN $BHD) $(date +%T)"
[ -n "$BHD" ] || { echo "usage: build_prg0.sh NAME HD BASE_NAME BASE_HD"; exit 2; }
[ -e $HD ] && { echo "STOP $HD がもうある"; exit 1; }
[ -e out/dot-npb.$NAME.html ] && { echo "STOP out/dot-npb.$NAME.html がもうある"; exit 1; }
[ -e $M ] && { echo "STOP $M がもうある"; exit 1; }
[ -d $BM ] || { echo "STOP 土台の mods $BM が無い"; exit 1; }
# 1) 辞書の門と組み立て（モジュールのデータの区間を書く）。門の自己試験が通らなければ止める
python3 -I $P/道具/prg2_build.py --selftest || exit 1
python3 -I $P/道具/prg2_build.py $BHD/engine.js $P/辞書 $D/tm_O53_99_zzci4r.js $P/結果/prg0_build --dict prg2-d0 || exit 1
# 2) mods の写しに当てる
cp -r $BM $M || exit 1
python3 -I $D/patch_prg0.py $M root90/build || exit 1
for f in $M/tm_O53_99_zzci4a.js $M/tm_O53_99_zzci4r.js $M/tm_O37_10_alog.js; do node --check $f || exit 1; done; echo "SYNTAX OK"
echo "-- 土台の mods との差"; diff -rq $BM $M
# 3) 組み立て（HTML とヘッドレス）
TPL=$BHD bash work/ci4/rbc.sh $NAME $M $HD; rc=$?; echo "EXIT rbc $rc"; [ $rc -eq 0 ] || exit 1
python3 -I $D/patch_hl_prg0.py $HD || exit 1; node --check $HD/headless-api.js || exit 1
# 4) P1 の確かめの値
python3 -I - "$S" "$NAME" "$BN" "$HD" "$BHD" "$M" "$BM" "$O" "$rc" <<'PYEOF'
import json, os, re, sys, hashlib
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
# 包む関数：変えた・足したモジュールで「名前 = function／async function」と代入している名前（足した行だけ）。土台の mods に無いファイルは root90/build の同じ名前と比べる
wrapped, decl = set(), set()
for k in modDiff:
    new = open(os.path.join(M, k), encoding='utf-8').read()
    ref = os.path.join(BM, k) if os.path.exists(os.path.join(BM, k)) else os.path.join('root90/build', k)
    olds = set(open(ref, encoding='utf-8').read().split('\n')) if os.path.exists(ref) else set()
    for ln in new.split('\n'):
        if ln in olds: continue
        for m in re.finditer(r'(?<![\w.])([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)?)\s*=\s*(?:async\s+)?function\b', ln):
            if m.group(1) not in ('const', 'let', 'var'): wrapped.add(m.group(1))
    for m in re.finditer(r'\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?function\b', new): decl.add(m.group(1))
wrapped -= decl
r = open(os.path.join(M, 'tm_O53_99_zzci4r.js'), encoding='utf-8').read()
code = '\n'.join(l for l in r.split('\n') if not l.lstrip().startswith('//'))
rng = re.findall(r'\bRND\s*\(|\bsRand\s*\(|\bduelRandom\s*\(|Math\.random|\bpick\s*\(|\bri\s*\(|\bchance\s*\(|\bgauss\s*\(|(?<![\w.])lg\.[a-z]', code)
# セーブに入る状態（N・S・V・g・ctx・記録の行）への書きこみ：代入・push・splice・delete
wr = re.findall(r'(?<![\w.$])(?:N|S|V|g|ctx|st|r|row|rec|o)\.[\w.\[\]\'"]+\s*(?:=(?!=)|\+=|-=|\+\+|--)|(?<![\w.$])(?:N|S|V)\.[\w.]+\.(?:push|splice|unshift|pop|shift)\s*\(|\bdelete\s+(?:N|S|V)\.', code)
o = {'name': NAME, 'base': BN, 'rbcExit': int(rc), 'refusedOrWarning': len(re.findall(r'refused|WARNING', log)),
     'guards': man(NAME).get('guards'), 'guardsBase': man(BN).get('guards'), 'guardsSame': man(NAME).get('guards') == man(BN).get('guards'),
     'moduleDiff': modDiff, 'headlessDiff': hlDiff, 'wrapped': sorted(wrapped), 'rngGrep': len(rng), 'rngHits': rng[:10], 'stateWriteGrep': len(wr), 'stateWriteHits': wr[:20]}
json.dump(o, open(os.path.join(O, 'p1_build.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('P1_BUILD', json.dumps({k: o[k] for k in ('rbcExit', 'refusedOrWarning', 'guardsSame', 'moduleDiff', 'headlessDiff', 'wrapped', 'rngGrep', 'stateWriteGrep')}, ensure_ascii=False))
PYEOF
diff out/dot-npb.$BN.html out/dot-npb.$NAME.html > $O/diff_html.diff; echo "html diff lines $(grep -c '^[<>]' $O/diff_html.diff)"
grep -o '"output_sha256": "[a-f0-9]*"' root90/var/$NAME/out/manifest.O53.json
echo "refused/WARNING $(grep -c 'refused\|WARNING' work/ci4/build_$NAME.log)"
# 版2：土台の mods に無いモジュール（root90/build から写した物）は root90/build の物と比べ、新しいモジュールはそのまま写す（版1は空の差を書いていた）
for f in $(diff -rq $BM $M | grep -o 'tm_[A-Za-z0-9_]*\.js' | sort -u); do if [ -e $BM/$f ]; then diff $BM/$f $M/$f > $O/mods_diff_$f.diff; elif [ -e root90/build/$f ]; then diff root90/build/$f $M/$f > $O/mods_diff_$f.diff; else cp $M/$f $O/$f.new; fi; done
diff $BHD/README.md $HD/README.md > $O/README_${BHD#headless}_${HD#headless}.diff; diff $BHD/headless-api.js $HD/headless-api.js > $O/headless-api_${BHD#headless}_${HD#headless}.diff
cp work/ci4/build_$NAME.log work/ci4/hlbuild_$NAME.log $O/ 2>/dev/null
echo "BUILD_PRG0_DONE $NAME $(date +%T)"
