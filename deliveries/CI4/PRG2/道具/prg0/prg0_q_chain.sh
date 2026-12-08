#!/bin/bash
# CI4 PRG2 PRG-0：回帰試験の順番の台本の差しかえ（本体B-2a-3 の b2a3_q_chain.sh の写しに、PRG-0 の P12 の静かな時間を1つ足しただけ）。書いた時刻はファイルの保存の時刻を見ること。
#  差しかえの理由：PRG-0 の P12（性能。計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §6）は、ほかの重い試験が 0 本の静かな時間に測る。
#   r130（B-2a-3 の T14。中央要求禁止の確かめ）が終わったあと、印のファイル locks/pause_reg を消す（r116〜r125 の再開）前は、回帰試験が止まったままなので静かにしやすい。
#   元の台本はその2つを続けて行うので、そのあいだに PRG-0 の静かな時間（prg0_quiet.sh）を入れる。r130 の前には入れない（ユーザーの指示「中央要求禁止の検証を優先」）。
#  差しかえの手順：元の台本（pid 17923）は r129 と B-2a-3 の列の終わりを待つところ（まだ何もしていない）で止め、この台本を同じ確かめから始めなおした。
#  元の手順（1〜4）・印の名前（B2A3_QC_*）・待ちの上限・ディスクの確かめは同じ。足したのは 3.5 だけ：
#   3.5 r130 が終わったら prg0_quiet.sh を回す（12 時間で静かにならなければ測らずに終わる）。終わり方によらず、そのあと 4 の再開へ進む（回帰試験の再開を必ず行う）。
#  以下は元の台本の説明。
# CI4 本体B-2a-3：計画 deliveries/CI4/本体B/CI4_BODY_B2a3_PLAN.md §3 の順番の台本（r129 → T12 の静かな時間 → r130 → r116〜r125 の再開）。
# b2a2_q_chain.sh の写しをもとに書いた。書いた時刻はファイルの保存の時刻を見ること。
#  1. r129 の終わり（out/r129/wait_go.out の R129-DONE）と、B-2a-3 の試験の列の終わり（lane_a1・lane_a2・lane_b・lane_c の B2A3_LANE_*_DONE）を待つ。
#     このとき一時停止の印（locks/pause_reg。heavy.sh 版2.7）に「allow r130」は無く、r130 の go.sh はまだ起こしていない（r116〜r125 も止まったまま）。
#  2. 静かな時間の台本 b2a3_quiet.sh を回す（ほかの重い試験・heavy.sh の外の node が 0 本になるのを待ってから測る。12 時間で静かにならなければ測らない）。
#  3. 印に「allow r130」を足し、r130（O57zh1・headless169。work/mk_reg130.py で作った）の go.sh を直接回す（r126 と同じ先回しの方法：work/prio/prio_reg.sh）。
#     開始と終わりの印「r130 start」「R130-DONE」を out/r130/wait_go.out に書く（out/r130/wait_go.sh は起こさない。2回回さないため）。
#  4. r130 が終わったら、印のファイル locks/pause_reg を消して r116〜r125 を再開する（待ちの列・結果・不合格・未確認は消さない。heavy.sh の入口で待っている試験がそのまま続く）。
#  ディスク：r130 を始める前と再開の前に、空きが 900 MB 未満なら待つ（B2A3_QC_DISK_WAIT を出す。空けるのは人が見てから。消さずに縮めるだけ）。
#  待つのは r129・列の終わりが最大 24 時間。過ぎたら測らずに止める（T12・T14 は未確認として報告に書く）。印のファイルが無ければ（だれかが再開した）止める。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; L=$S/locks; PF=$L/pause_reg; O=$S/out/ci4b2a3; R=$S/out/r130
D3=/home/user/fastapi/deliveries/CI4/本体B/道具/b2a3
trap 'echo "B2A3_QC_DONE $(date +%T)"' EXIT
[ -e "$PF" ] || { echo "STOP 印のファイルが無い（一時停止が解けている）。測らない"; exit 1; }
grep -qx "allow r130" "$PF" && { echo "STOP 印にもう allow r130 がある"; exit 1; }
grep -q "r130 start" $R/wait_go.out 2>/dev/null && { echo "STOP r130 はもう始まっていた"; exit 1; }
[ -f $R/go.sh ] || { echo "STOP r130 の台本が無い"; exit 1; }
ok() { grep -aq "R129-DONE" $S/out/r129/wait_go.out 2>/dev/null || return 1
  local x; for x in A1 A2 B C; do grep -aq "B2A3_LANE_${x}_DONE" $O/lane_$(echo $x | tr A-Z a-z).out 2>/dev/null || return 1; done; return 0; }
t0=$(date +%s)
while ! ok; do [ $(( $(date +%s) - t0 )) -ge 86400 ] && { echo "B2A3_QC_TIMEOUT 24時間で r129・列が終わらなかったので測らない $(date +%T)"; exit 3; }; sleep 30; done
echo "B2A3_QC_GO $(date +%T) waited=$(( $(date +%s) - t0 ))s pause=[$(tr '\n' ' ' < $PF | cut -c1-200)]"
[ -e "$PF" ] || { echo "STOP 印のファイルが無い（だれかが再開した）。静かな時間にならないので測らない"; exit 1; }
bash $S/work/ci4b2a3/b2a3_quiet.sh > $O/b2a3_quiet.out 2>&1; echo "B2A3_QC_QUIET_EXIT $? $(date +%T)"
grep -a "B2A_Q_WAIT\|^EXIT\|B2A_COMPOSE\|NOT_QUIET" $O/b2a3_quiet.out | cut -c1-200
disk() { local w=0; while [ $(df -m / | tail -1 | awk '{print $4}') -lt 900 ]; do [ $w = 0 ] && echo "B2A3_QC_DISK_WAIT $1 free=$(df -h / | tail -1 | awk '{print $4}') $(date +%T)"; w=1; sleep 60; done; [ $w = 1 ] && echo "B2A3_QC_DISK_OK $1 $(date +%T)"; return 0; }
disk r130
[ -e "$PF" ] || { echo "STOP 印のファイルが無い（だれかが再開した）。r130 は先回しせず、r116〜r125 のあとにまわす"; exit 1; }
grep -qx "allow r130" "$PF" || echo "allow r130" >> "$PF"; echo "B2A3_QC_ALLOW $(date +%T) $(tr '\n' ' ' < $PF | cut -c1-200)"
{ echo "==> 先回し（計画 CI4_BODY_B2a3_PLAN.md §3。B-2a-3 の T14）。r129 と T12 の静かな時間のあとに始める $(date +%T)（道具/b2a3/b2a3_q_chain.sh）"; echo "r130 start $(date +%T)"; bash $R/go.sh; echo "R130-DONE $(date +%T)"; } >> $R/wait_go.out 2>&1
echo "B2A3_QC_R130_END $(date +%T) $(tail -2 $R/started.txt 2>/dev/null | tr '\n' ' ' | cut -c1-200)"
PQ=$S/out/prg2/prg0; mkdir -p $PQ
echo "PRG0_QC_QUIET_GO $(date +%T)"; bash $S/work/prg0/run/prg0_quiet.sh > $PQ/prg0_quiet.out 2>&1; echo "PRG0_QC_QUIET_EXIT $? $(date +%T)"
grep -a "PRG0_Q_WAIT\|^EXIT\|PRG0_COMPOSE\|NOT_QUIET" $PQ/prg0_quiet.out | cut -c1-240
disk resume
if [ -e "$PF" ]; then cp "$PF" $O/pause_reg_最後の中身.txt; rm -f "$PF"; echo "B2A3_QC_RESUME r116〜r125 を再開した（印のファイルを消した。中身の写し $O/pause_reg_最後の中身.txt） $(date +%T)"; else echo "NOTE 印のファイルはもう無かった（再開ずみ）"; fi
