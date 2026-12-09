#!/bin/bash
# 試しの組み立て（O57zh4g の正式の組み立ての前。結果/ と 道具/ の zzci4r は書きかえない）：辞書（新〜新5＋D45b）を門 版8 に通し、headless172f の写しのデータの行だけを置きかえて U を回す
set -u
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; P=/home/user/fastapi/deliveries/CI4/PRG2; D=$P/道具/prg2e
W=$S/work/try_g; [ -e $W ] && { echo "STOP $W がもうある"; exit 1; }; mkdir -p $W/build
cp $D/tm_O53_99_zzci4r.js $W/zz.js
python3 -I $D/prg2_build4.py $S/headless172e/engine.js $P/辞書 $W/zz.js $W/build --dict prg2-d2.6 --new 新,新2,新3,新4,新5 > $W/build4.log 2>&1; echo "build4 exit $?"; tail -3 $W/build4.log | cut -c1-300
cp -r $S/headless172f $W/hd
python3 -I - "$D/tm_O53_99_zzci4r.js" "$W/zz.js" "$W/hd/engine.js" <<'PY'
import sys
a = open(sys.argv[1], encoding='utf8').read().split('\n'); b = open(sys.argv[2], encoding='utf8').read().split('\n'); e = open(sys.argv[3], encoding='utf8').read()
n = 0
for k in ('const PRG2_DICT ', 'const PRG2_BUILD ', 'const PRG2_NEW_MEANINGS ', 'const PRG2_NEW_VARIANTS ', 'const PRG2_NEAR '):
    x = [s for s in a if s.startswith(k)]; y = [s for s in b if s.startswith(k)]
    assert len(x) == 1 and len(y) == 1, k
    if x[0] != y[0]:
        assert e.count(x[0]) == 1, ('engine', k, e.count(x[0])); e = e.replace(x[0], y[0]); n += 1
open(sys.argv[3], 'w', encoding='utf8').write(e); print('TRY_REPLACED', n)
PY
node --check $W/hd/engine.js && echo SYNTAX_OK
cd $S/harness && bash heavy.sh hl timeout 1800 node $D/prg2_unit.js $W/hd $W/unit.json > $W/unit.log 2>&1; echo "unit exit $?"
grep -E "^PRG2_UNIT|^FAIL" $W/unit.log | cut -c1-600
echo TRY_G_DONE
