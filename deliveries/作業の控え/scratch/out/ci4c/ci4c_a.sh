#!/bin/bash
# 2026-12-07 O57zd3 の写し（ci4b_*.sh から版の名前・結果の場所 out/ci4c・モジュールの場所 mods_d3 だけを変えた）。O57zd2 の試験の途中で、B-8(a) の折り返しの続きを足した版（計画の §4）。書いた時刻はファイルの保存の時刻を見ること。
# CI4 第1段.2（O57zd3・headless152l）：ヘッドレスの列。書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。計画は work/ci4b/CI4B_PLAN.md（基準は試験の前に決めた）。
#   B-T3：ci4_quick を headless152l で回し、headless152j の出力（out/rl/a/quick.json、同じセーブ・同じ道具）と audcmp.py で比べる。
#   B-T4：same_hl（headless152l と headless152j）。B-T9：off_innsave（headless152l を headless152j と比べる）、x_ils1〜6 を両方で回して比べる（x_ils6 のセーブは x_ils6_prep.js の2版目）。
#   重い試験は heavy.sh の先着順。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4c/a; mkdir -p $H; SV=../work/ci4/in/real_2004_G_O57wa.json; IS=$S/work/hl6b_a.json
node inputs_protect.js check > $H/inputs_a.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|SAME-ALL|PASS|FAIL' | tail -1 | cut -c1-200; }
run hl quick 3600 node ci4_quick.js ../headless152l $SV $H/quick.json
python3 -I $S/work/ci4b/audcmp.py $S/out/rl/a/quick.json $H/quick.json > $H/audcmp.txt 2>&1; echo "EXIT audcmp $?"; tail -3 $H/audcmp.txt
run hl same_hl 5400 node /home/user/fastapi/.claude/skills/dot-npb-design/scripts/same_hl.js ../headless152l ../headless152j
run hl innsave 3600 node --max-old-space-size=3000 off_innsave.js ../headless152l ../headless152j $IS $H/w_is $H/innsave.json
for i in 1 2 3 4 5; do for hd in headless152j headless152l; do run hl x_ils${i}_$hd 1800 node x_ils$i.js ../$hd $IS; done
  a=$H/x_ils${i}_headless152j.log; b=$H/x_ils${i}_headless152l.log; cmp -s <(grep -av '^heavy.sh\|^EXIT' $a) <(grep -av '^heavy.sh\|^EXIT' $b) && echo "x_ils$i same" || echo "x_ils$i DIFF"; done | tee $H/x_ils_cmp.txt
for hd in headless152j headless152l; do
  run hl x6prep_$hd 1800 node $S/work/rl/x_ils6_prep.js ../$hd $IS $H/f_$hd.save.json $H/f2_$hd.save.json
  run hl x_ils6_$hd 1800 node x_ils6.js ../$hd $H/f_$hd.save.json $H/f2_$hd.save.json; done
{ for t in x6prep x_ils6; do cmp -s <(grep -av '^heavy.sh\|^EXIT' $H/${t}_headless152j.log) <(grep -av '^heavy.sh\|^EXIT' $H/${t}_headless152l.log) && echo "$t same" || echo "$t DIFF"; done
  cmp -s $H/f_headless152j.save.json $H/f_headless152l.save.json && echo "f（イニングのセーブ入り）は両方の版でバイトまで同じ" || echo "f は版でちがう"; } | tee -a $H/x_ils_cmp.txt
rm -f $H/f_*.save.json $H/f2_*.save.json
echo "CI4C_A_DONE $(date +%T)"
