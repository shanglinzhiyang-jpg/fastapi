#!/bin/bash
# PRG-2.4（O57zh4g）の残り：P14（r137→r138）・判定・P16 台帳・判定のやりなおし。読むだけの道具だけを回す。
set -u
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
P=/home/user/fastapi/deliveries/CI4/PRG2
H=$S/out/prg2/prg2e/t; R=$P/結果/prg2_O57zh4g
grep -q R138-DONE $S/out/r138/wait_go.out || { echo "STOP r138 がまだ"; exit 2; }
source $P/道具/prg2e/prg2_env.sh > /dev/null || { echo "STOP prg2e の env"; exit 2; }   # 判定は PRG2_NAME=O57zh4g・PRG2_HD=headless172g
[ "$PRG2_NAME" = O57zh4g ] || { echo "STOP 版の名前 $PRG2_NAME"; exit 2; }
H=$S/out/prg2/prg2e/t
[ -f $H/p15_review.txt ] || cp $P/結果/prg2_review/P15_O57zh4g/p15_review.txt $H/p15_review.txt
python3 -I /home/user/fastapi/deliveries/CI4/本体B/道具/b2a2/t14_cmp.py $R/p14_reg.txt $R/p14_reg.json $S/out/r138 $S/out/r137 || { echo "STOP t14_cmp"; exit 3; }
python3 -I - "$R/p14_reg.json" "$H/p14_regcmp.json" <<'PY'
import json, sys
r = json.load(open(sys.argv[1], encoding='utf8'))[0]
r['gone'] = len(r['vanished'])
r['src'] = '道具 本体B/道具/b2a2/t14_cmp.py（regcmp.py）で r137（O57zh4e）→r138（O57zh4g）を比べた。結果/prg2_O57zh4g/p14_reg.txt'
json.dump(r, open(sys.argv[2], 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print('P14_REGCMP', r['label'], 'compared', r['compared'], 'newFail', r['newFail'], 'gone', r['gone'], 'changed', len(r['changed']))
PY
python3 -I $P/道具/prg2e/prg2_judge3.py $H > $H/judge_pre16.out 2>&1; echo "judge1 exit $?"
python3 -I $P/道具/prg2e/prg2_ledger.py $H/prg2_judge3.json $H/p16_ledger.tsv; echo "ledger exit $?"
python3 -I $P/道具/prg2e/prg2_judge3.py $H > $H/judge_final.out 2>&1; echo "judge2 exit $?"
cp $H/p14_regcmp.json $H/p16_ledger.tsv $H/prg2_judge3.json $R/
cp $H/judge_final.out $R/judge.out
grep -E "^(PASS|FAIL|UNVERIFIED|PARTIAL)" $H/judge_final.out | cut -c1-200
echo FIN116_DONE
