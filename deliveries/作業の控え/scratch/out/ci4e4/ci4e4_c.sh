#!/bin/bash
# CI4 第2段.2b-2：計画 §5 の追加の検査（G-T5d-2：own の無い headless152o のエンジン＋新しい headless-api.js、G-T8c：混ざった recent）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4e4/a; ST=$S/out/r76/pq_state.json
p1gate() { local P=$S/out/ci4e2/ci4e2_p1.out; for i in $(seq 1 240); do if grep -q "==> ui" $P 2>/dev/null && ! grep -q CI4E2_P1_DONE $P 2>/dev/null; then sleep 30; else return; fi; done; }
run() { local cls=$1 n=$2 to=$3; shift 3; p1gate; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -aE '^(PASS|FAIL|UNVERIFIED|INFO) ' $H/$n.log | cut -c1-200; }
rm -rf $S/out/ci4e4/oldeng2; mkdir -p $S/out/ci4e4/oldeng2; (cd $S/headless152o && tar cf - --exclude=.ok .) | (cd $S/out/ci4e4/oldeng2 && tar xf -); cp $S/headless152q/headless-api.js $S/headless152q/README.md $S/out/ci4e4/oldeng2/
grep -c "ci4OwnSigns" $S/out/ci4e4/oldeng2/engine.js | sed 's/^/oldeng2 engine の ci4OwnSigns の数（0 であること）：/'
run hl own2_oldeng2 3600 node ci4_own2.js $S/out/ci4e4/oldeng2 $H/own2_oldeng2.json --save $ST --oldeng --seed 31 --id G-T5d-2
run hl own2_g8c 3600 node ci4_own2.js ../headless152q $H/own2_g8c.json --save $ST --games 2 --seed 31 --g8c
echo "CI4E4_C_DONE $(date +%T)"
