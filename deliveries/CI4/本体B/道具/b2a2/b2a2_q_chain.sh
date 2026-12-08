#!/bin/bash
# CI4 本体B-2a-2：T12 の静かな時間を、計画 §3 のとおり「回帰試験と回帰試験のあいだ（r126 の終わりと r127 の始まりのあいだ）」に作る順番の台本。書いた時刻はファイルの保存の時刻を見ること。
#  1. 一時停止の印（locks/pause_reg。heavy.sh 版2.7）から「allow r127」の行を外す（r126 が終わっても r127 の試験は heavy.sh の入口で待つ。待ちの列・結果は消さない）。
#  2. r126 の終わり（out/r126/wait_go.out の R126-DONE）と、B-2a-2 の試験の列の終わり（lane_a2・lane_b・lane_c・lane_t10r の _DONE）を待つ。
#  3. 静かな時間の台本 b2a2_quiet.sh を回す（ほかの重い試験が 0 本になるのを待ってから測る。12 時間で静かにならなければ測らない）。
#  4. 終わったら（途中で止めても）「allow r127」の行をもどす。
#  待つのは最大 8 時間。8 時間で r126 または列が終わらなければ、測らずに印をもどして止める（T12 は未確認として報告に書く）。
#  13:13 に一度、r126 の途中で新しい開始を止める方法（b2a2_quiet.sh を直接）で始めたが、計画 §3 の方法でないので 13:13:44 に止めた（測る前。出力 b2a2_quiet_取りやめ_1313.out）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; L=$S/locks; PF=$L/pause_reg; O=$S/out/ci4b2a2
restore() { if [ -e "$PF" ] && ! grep -qx "allow r127" "$PF"; then echo "allow r127" >> "$PF"; fi; echo "B2A2_QC_RESTORE $(date +%T) $(tr '\n' ' ' < $PF 2>/dev/null)"; }
trap 'restore; echo "B2A2_QC_DONE $(date +%T)"' EXIT
[ -e "$PF" ] || { echo "STOP 印のファイルが無い（一時停止が解けている）。測らない"; exit 1; }
grep -v -x "allow r127" "$PF" > "$PF.tmp.$$" && mv "$PF.tmp.$$" "$PF"
echo "B2A2_QC_HOLD_R127 $(date +%T) $(tr '\n' ' ' < $PF)"
ok() { grep -aq "R126-DONE" $S/out/r126/wait_go.out 2>/dev/null || return 1
  local x; for x in A2 B C T10R; do f=$O/lane_$(echo $x | tr A-Z a-z).out; grep -aq "B2A2_LANE_${x}_DONE" $f 2>/dev/null || return 1; done; return 0; }
t0=$(date +%s)
while ! ok; do [ $(( $(date +%s) - t0 )) -ge 28800 ] && { echo "B2A2_QC_TIMEOUT 8時間で r126・列が終わらなかったので測らない $(date +%T)"; exit 3; }; sleep 30; done
echo "B2A2_QC_GO $(date +%T) waited=$(( $(date +%s) - t0 ))s"
bash $S/work/b2a2_quiet.sh > $O/b2a2_quiet.out 2>&1; echo "B2A2_QC_QUIET_EXIT $? $(date +%T)"
grep -a "B2A_Q_WAIT\|^EXIT\|B2A_COMPOSE\|NOT_QUIET" $O/b2a2_quiet.out | cut -c1-200
