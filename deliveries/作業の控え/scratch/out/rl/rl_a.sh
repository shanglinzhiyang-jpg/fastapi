#!/bin/bash
# 直し版 RL1（O57zd1・headless152j）：ヘッドレスの列。書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。計画は work/rl/RL_PLAN.md（基準は試験の前に決めた）。
#   RL-4：same_hl（headless152j と headless152i）。RL-6：イニングのセーブの試験（off_innsave は headless152i を前の版として比べる。x_ils1〜5 は両方で回して出力を比べる）。
#   RL-8：ci4_quick（ブラウザの列の ci4_real が読む）。重い試験は heavy.sh の先着順。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/rl/a; mkdir -p $H; SV=../work/ci4/in/real_2004_G_O57wa.json; IS=$S/work/hl6b_a.json
node inputs_protect.js check > $H/inputs_a.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -aE '^SUMMARY|SAME-ALL|PASS|FAIL' $H/$n.log | tail -1 | cut -c1-200; }
run hl same_hl 5400 node /home/user/fastapi/.claude/skills/dot-npb-design/scripts/same_hl.js ../headless152j ../headless152i
run hl quick 3600 node ci4_quick.js ../headless152j $SV $H/quick.json
run hl innsave 3600 node --max-old-space-size=3000 off_innsave.js ../headless152j ../headless152i $IS $H/w_is $H/innsave.json
for i in 1 2 3 4 5; do for hd in headless152i headless152j; do run hl x_ils${i}_$hd 1800 node x_ils$i.js ../$hd $IS; done
  a=$H/x_ils${i}_headless152i.log; b=$H/x_ils${i}_headless152j.log; cmp -s <(grep -v '^EXIT\|ms\b' $a) <(grep -v '^EXIT\|ms\b' $b) && echo "x_ils$i same" || echo "x_ils$i DIFF"; done | tee $H/x_ils_cmp.txt
echo "RL_A_DONE $(date +%T)"
