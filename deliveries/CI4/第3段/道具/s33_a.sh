#!/bin/bash
# CI4 第3段.3：軽い列（S33-T1 単体の試験・S33-T2 行き来の試験）。計画 deliveries/CI4/第3段/CI4_S3_3_PLAN.md §3。node だけで軽いので heavy.sh を通さない。
# 書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; H=$S/out/s33/a; mkdir -p $H
D3=/home/user/fastapi/deliveries/CI4/第3段/道具
Z2=$S/work/s32/mods_O57zg2/tm_O53_99_zplog.js; Z1=$S/work/ci4b1/mods_O57zg1/tm_O53_99_zplog.js; MU=$S/work/s33/mut_noxs_zplog.js; OLD=$S/work/ci4c2/mods_c2/tm_O53_99_zplog.js
trap 'echo "S33_A_DONE $(date +%T)"' EXIT
sha256sum $Z2 $Z1 $MU $OLD > $H/inputs_sha.txt
# S33-T1
for n in zg2:$Z2 zg1:$Z1 mut:$MU; do k=${n%%:*}; f=${n#*:}; echo "==> unit_$k $(date +%T)"; timeout 600 node $D3/unit_s33.js $f > $H/unit_$k.txt 2>&1; echo "EXIT unit_$k $? end=$(date +%T)"; grep -aE 'UNIT_|FAIL' $H/unit_$k.txt | cut -c1-200 | tail -5; done
# S33-T2：種 101〜108・手の数 6000、新しい側 zg2・zg1、古い側は第3段.1 より前
: > $H/mix.jsonl
for sd in 101 102 103 104 105 106 107 108; do for n in zg2:$Z2 zg1:$Z1; do k=${n%%:*}; f=${n#*:}
  o=$(timeout 900 node $D3/mix_s33.js $f $OLD $sd 6000 2> $H/mix_${k}_$sd.err); rc=$?
  echo "{\"new\":\"$k\",\"rc\":$rc,\"out\":${o:-null}}" >> $H/mix.jsonl; echo "EXIT mix_${k}_$sd $rc $(echo "$o" | cut -c1-160)"; done; done
