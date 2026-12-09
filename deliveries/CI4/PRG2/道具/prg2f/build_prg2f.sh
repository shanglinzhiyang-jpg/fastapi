#!/bin/bash
# 計画 §10 D46（PRG-2.5）：道具/prg2e/build_prg2e.sh の写し（この dir の build_prg2e.sh は写しの元のまま残す）。変えたのは置き場所（道具 道具/prg2f・組み立ての出力 結果/prg2f_build）・
#  組み立て prg2_build5.py（門 版9・上書きの表の requires）・README の節 patch_hl_prg2f.py（数を組み立ての出力から書く）・終わりの印の名前だけ。書いた時刻は commit を見ること。
#  DICT=prg2-d2.7 NEWDIRS=新,新2,新3,新4,新5,新6 bash build_prg2f.sh O57zh4h headless172h O57zh4g headless172g
# --- 以下は build_prg2e.sh の説明 ---
# 計画 §10 D45（PRG-2.4）：道具/prg2d/build_prg2d.sh の写し。変えたのは置き場所（道具 道具/prg2e・組み立ての出力 結果/prg2e_build）・組み立て prg2_build4.py（門 版8）・
#  README の節 patch_hl_prg2e.py（数を組み立ての出力から書く）だけ。書いた時刻はファイルの保存の時刻（git の commit）を見ること。
#  DICT=prg2-d2.5 NEWDIRS=新,新2,新3,新4,新5 bash build_prg2e.sh O57zh4f headless172f O57zh4e headless172e
# --- 以下は build_prg2d.sh の説明 ---
# 計画 §10 D44（PRG-2.3）：道具/prg2c/build_prg2c.sh の写し。
# CI4 PRG2 PRG-2.2 の組み立ての台本（計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §10 D40・D41）。build_prg2.sh を写した（build_prg2.sh は変えない）。書いた時刻はファイルの保存の時刻を見ること。
#  bash build_prg2c.sh O57zh4c headless172c O57zh4b headless172b [O57zh3f headless171f]
#     （計画 §10 D42：作る元は O57zh4b・headless172b、P1 の比べる土台は 5・6 番目の引数〔既定 O57zh3f・headless171f。prg2_env.sh の BN・BHD と同じ。mods は work/ci4b2a7/mods_O57zh3f〕）
#     土台 O57zh4b の mods（work/prg2/mods_O57zh4b。zzci4a の CI4_PRE の style はもう入っている）を写し、prg2_build3.py（門＝prg2_gate3 版7・上書きの表）で辞書（既存＋辞書/新・新2・新3）のデータの区間を
#     この dir の tm_O53_99_zzci4r.js（PRG-2.2：C1〜C4）に書いてから、zzci4r だけを mods に写す。
#     ヘッドレスは headless172b を雛形にし、patch_hl_prg2c.py で README の節を足す。P1 の確かめの値は build_prg1.sh と同じ形で out/prg2/build_<NAME>/p1_build.json に書く。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
P=/home/user/fastapi/deliveries/CI4/PRG2; D=$P/道具/prg2f
NAME=$1; HD=$2; BN=$3; BHD=$4; PBN=${5:-O57zh3f}; PBHD=${6:-headless171f}; PBM=work/ci4b2a7/mods_$PBN; [ -d $PBM ] || PBM=work/ci4b2a6/mods_$PBN; W=work/prg2; M=$W/mods_$NAME; O=out/prg2/build_$NAME; BM=work/prg2/mods_$BN; mkdir -p $O $W
echo "==> build_prg2c $NAME $HD (土台 $BN $BHD) $(date +%T)"
[ -n "$BHD" ] || { echo "usage: build_prg2c.sh NAME HD BASE_NAME BASE_HD"; exit 2; }
[ -e $HD ] && { echo "STOP $HD がもうある"; exit 1; }
[ -e out/dot-npb.$NAME.html ] && { echo "STOP out/dot-npb.$NAME.html がもうある"; exit 1; }
[ -e $M ] && { echo "STOP $M がもうある"; exit 1; }
[ -d $BM ] || { echo "STOP 土台の mods $BM が無い"; exit 1; }
[ -d $PBM ] || { echo "STOP P1 の土台の mods $PBM が無い"; exit 1; }
[ -d $PBHD ] || { echo "STOP P1 の土台のヘッドレス $PBHD が無い"; exit 1; }
# 1) 辞書の門と組み立て（モジュールのデータの区間を書く）。門の自己試験が通らなければ止める
python3 -I $D/prg2_build5.py --selftest $BHD/engine.js || exit 1
python3 -I $D/prg2_build5.py $BHD/engine.js $P/辞書 $D/tm_O53_99_zzci4r.js $P/結果/prg2f_build --dict ${DICT:-prg2-d2.7} --new ${NEWDIRS:-新,新2,新3,新4,新5,新6} || exit 1
# 2) mods の写しに当てる
cp -r $BM $M || exit 1
cp $D/tm_O53_99_zzci4r.js $M/tm_O53_99_zzci4r.js || exit 1
for f in $M/tm_O53_99_zzci4a.js $M/tm_O53_99_zzci4r.js; do node --check $f || exit 1; done; echo "SYNTAX OK"
echo "-- 土台の mods との差"; diff -rq $BM $M
# 3) 組み立て（HTML とヘッドレス）
TPL=$BHD bash work/ci4/rbc.sh $NAME $M $HD; rc=$?; echo "EXIT rbc $rc"; [ $rc -eq 0 ] || exit 1
python3 -I $D/patch_hl_prg2f.py $HD $P || exit 1; node --check $HD/headless-api.js || exit 1
# 4) P1 の確かめの値
echo "-- P1 の土台 $PBN（$PBM・$PBHD）の mods との差"; diff -rq $PBM $M
python3 -I - "$S" "$NAME" "$PBN" "$HD" "$PBHD" "$M" "$PBM" "$O" "$rc" <<'PYEOF'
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
diff out/dot-npb.$BN.html out/dot-npb.$NAME.html > $O/diff_html.diff; echo "html diff lines $(grep -c '^[<>]' $O/diff_html.diff)（$BN と）"
diff out/dot-npb.$PBN.html out/dot-npb.$NAME.html > $O/diff_html_$PBN.diff; echo "html diff lines $(grep -c '^[<>]' $O/diff_html_$PBN.diff)（P1 の土台 $PBN と）"
grep -o '"output_sha256": "[a-f0-9]*"' root90/var/$NAME/out/manifest.O53.json
echo "refused/WARNING $(grep -c 'refused\|WARNING' work/ci4/build_$NAME.log)"
# 版2：土台の mods に無いモジュール（root90/build から写した物）は root90/build の物と比べ、新しいモジュールはそのまま写す（版1は空の差を書いていた）
for f in $(diff -rq $BM $M | grep -o 'tm_[A-Za-z0-9_]*\.js' | sort -u); do if [ -e $BM/$f ]; then diff $BM/$f $M/$f > $O/mods_diff_$f.diff; elif [ -e root90/build/$f ]; then diff root90/build/$f $M/$f > $O/mods_diff_$f.diff; else cp $M/$f $O/$f.new; fi; done
diff $BHD/README.md $HD/README.md > $O/README_${BHD#headless}_${HD#headless}.diff; diff $BHD/headless-api.js $HD/headless-api.js > $O/headless-api_${BHD#headless}_${HD#headless}.diff
cp work/ci4/build_$NAME.log work/ci4/hlbuild_$NAME.log $O/ 2>/dev/null
echo "BUILD_PRG2F_DONE $NAME $(date +%T)"
