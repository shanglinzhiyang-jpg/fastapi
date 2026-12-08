#!/bin/bash
# A2-T11（文：M9・M10）の点検。計画 CI4_BODY_A2_PLAN.md の A2-T11 の基準をそのまま grep で数える。
# bash ci4a2_t11.sh <module.js> <html> <README.md> <本体A の計画.md>
M=$1; H=$2; R=$3; P=$4; fail=0
echo "時刻 $(date '+%F %T')  module=$(sha256sum $M | cut -c1-16) html=$(basename $H) readme=$(sha256sum $R | cut -c1-16)"
echo "== 1 決めた言葉（module と html に 1 以上）"
for w in '試合の最初の1球を確定する前' 'ブラウザではもどらない' 'legacy と同じになるように作った' '本体A の A-T3 で'; do a=$(grep -c -F "$w" $M); b=$(grep -c -F "$w" $H); st=PASS; [ $a -ge 1 ] && [ $b -ge 1 ] || { st=FAIL; fail=1; }; printf '%s\t%s\tmod=%s\thtml=%s\n' $st "$w" $a $b; done
echo "== 2 前の言い切り（module・README に 0。html は CI4 の区間の外の物を書く）"
for w in '試合の最初の1球の前で止まる' '試合の結果・乱数・成績・1035 の判断は legacy と同じ。'; do a=$(grep -c -F "$w" $M); r=$(grep -c -F "$w" $R); b=$(grep -c -F "$w" $H); st=PASS; [ $a -eq 0 ] && [ $r -eq 0 ] || { st=FAIL; fail=1; }; printf '%s\t%s\tmod=%s\treadme=%s\thtml=%s\n' $st "$w" $a $r $b
  [ $b -gt 0 ] && grep -n -F "$w" $H | while IFS=: read -r ln rest; do echo "    html $ln 行：$(awk -v l=$ln 'NR<=l && /^\/\/ =====/ {x=$0} NR==l{print substr(x,1,90); exit}' $H)"; done; done
echo "== 3 README の CI4 本体 第A段の節（1 以上）"
sec=$(awk '/CI4 本体 第A段/{f=1} f' $R)
for w in 読みこみ 取り消し 作りなおし configHash coverage cons; do c=$(echo "$sec" | grep -c -F "$w"); st=PASS; [ $c -ge 1 ] || { st=FAIL; fail=1; }; printf '%s\t%s\t%s\n' $st "$w" $c; done
echo "== 4 本体A の計画 §7 に M10 の3点"
for w in daytxStopLines modeOk modeError 'legacy でも包む' M8; do c=$(sed -n '/^## 7/,$p' $P | grep -c -F "$w"); st=PASS; [ $c -ge 1 ] || { st=FAIL; fail=1; }; printf '%s\t%s\t%s\n' $st "$w" $c; done
[ $fail = 0 ] && echo "A2-T11 PASS" || echo "A2-T11 FAIL"
