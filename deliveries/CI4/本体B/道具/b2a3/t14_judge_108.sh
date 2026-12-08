#!/bin/bash
# 納品 108（本体B-2a-3）の後半：r130 が終わったあと（静かな時間の測りの外で）回す。計画 CI4_BODY_B2a3_PLAN.md D2：T14 は r129m と r126 とくらべる。生の r129 との比べは参考。
#  判定（b2a3_judge.py）の前の出力は名前を変えて残す。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; T=$S/out/ci4b2a3/t; D=/home/user/fastapi/deliveries/CI4/本体B/道具
if pgrep -f 'b2a3_quiet_v2\.sh|prg0_quiet(_p12)?\.sh|prg1_quiet\.sh' >/dev/null; then echo "STOP 静かな時間の測りが動いている"; exit 1; fi
[ -f $S/out/r130/started.txt ] || { echo "STOP r130 が無い"; exit 1; }
echo "==> D108_T14 $(date +%T)"
python3 -I $D/b2a2/t14_cmp.py $T/t14_reg.txt $T/t14_reg.json $S/out/r130 $S/out/r129m $S/out/r126; echo "EXIT t14 $?"
python3 -I $D/b2a2/t14_cmp.py "$T/t14_reg_参考_r129そのまま.txt" "$T/t14_reg_参考_r129そのまま.json" $S/out/r130 $S/out/r129; echo "EXIT t14ref $?"
cat $T/t14_reg.txt | head -20
[ -f $T/b2a3_judge.json ] && cp -n $T/b2a3_judge.json "$T/b2a3_judge_v3_T12T14まえ.json"; [ -f $T/b2a3_judge.txt ] && cp -n $T/b2a3_judge.txt "$T/b2a3_judge_v3_T12T14まえ.txt"
python3 -I $D/b2a3/b2a3_judge.py $T > $T/b2a3_judge.txt 2>&1; echo "EXIT judge $?"
tail -25 $T/b2a3_judge.txt | cut -c1-300
echo "D108_T14_DONE $(date +%T)"
