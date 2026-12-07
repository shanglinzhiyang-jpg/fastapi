#!/bin/bash
# 直し版 RL1 の RL-6 の残り：x_ils6（計画に「x_ils1〜6」と書いたが、rl_a.sh は 1〜5 だけを回していた）。書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。
# x_ils6 はセーブを2つ（イニングのセーブあり・なし）とる道具で、前に回したときのコマンドは残っていない。渡すセーブは work/rl/x_ils6_prep.js で作る（x_ils5 と同じ手順）。
# 2回目（rl_e2.sh）：1回目（rl_e.sh・out/rl/e）は渡すセーブにイニングのセーブが入っていなかった（道具の1版目の誤り）。x_ils6_prep.js の2版目（g.save で取る）で回しなおす。
# 両方の版で回し、出力を比べる（heavy.sh の行と EXIT の行を除く）。重い試験は heavy.sh の先着順。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/rl/e2; mkdir -p $H; IS=$S/work/hl6b_a.json
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -av '^heavy.sh' $H/$n.log | tail -2 | cut -c1-300; }
for hd in headless152i headless152j; do
  run hl prep_$hd 1800 node $S/work/rl/x_ils6_prep.js ../$hd $IS $H/f_$hd.save.json $H/f2_$hd.save.json
  run hl x_ils6_$hd 1800 node x_ils6.js ../$hd $H/f_$hd.save.json $H/f2_$hd.save.json
done
{ for t in prep x_ils6; do a=$H/${t}_headless152i.log; b=$H/${t}_headless152j.log; if cmp -s <(grep -av '^heavy.sh\|^EXIT' $a) <(grep -av '^heavy.sh\|^EXIT' $b); then echo "$t same"; else echo "$t DIFF"; diff <(grep -av '^heavy.sh\|^EXIT' $a) <(grep -av '^heavy.sh\|^EXIT' $b) | head -20; fi; done
  cmp -s $H/f_headless152i.save.json $H/f_headless152j.save.json && echo "f（イニングのセーブ入り）は両方の版でバイトまで同じ" || echo "f は版でちがう"; } | tee $H/x_ils6_cmp.txt
echo "RL_E2_DONE $(date +%T)"
