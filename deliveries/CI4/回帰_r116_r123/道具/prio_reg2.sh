#!/bin/bash
# 回帰試験の先回し（ユーザーの指示 2026-12-08「B-2a を優先・中央要求禁止の検証を優先しつつ、残りの回帰試験も後でかならず再開」）。書いた時刻はファイルの保存の時刻を見ること。
# 本体B-2a の T14（O57zg8 の回帰試験を r126〔O57zg6〕と r127〔O57zg5＝B13-T10〕の両方と比べる）の土台の2回を、止めている r116〜r125 より先に回す。
#  1. 本体B-2a の列（b2a_chain.sh。T12 の静かな時間と判定まで）の終わり（B2A_CHAIN_DONE、または go_b2a.sh の GO_B2A_STOP）を待つ。
#     prio_reg2.sh：prio_reg.sh の写し。ユーザーの指示（2026-12-08 11時半ごろ）「B-2a の実装を最優先にしてよい。できたら納品して更新したゲームを」により、待つ物を B-1-3 の静かな時間から B-2a の列の終わりに変えた（B-2a に機械を全部使わせる）。
#  2. ディスクの空きのため、比べを済ませた r115 の作業用の大きなファイルを縮める（gz_reg.py。消さない。比べの項目が減らないことは r108・r111 で確かめた）。
#  3. 一時停止の印のファイルに allow r126・allow r127 を足す（ほかの回は止まったまま）。
#  4. r126 の古い待ち（r125 の終わりを待つ wait_go.sh）を止める（r126 を2回回さないため）。r126 をいま回し、終わりの印 R126-DONE を r126/wait_go.out に書く（r127 の待ちが読む）。
#  r127 の待ち（out/r127/wait_go.sh）は別に起こす（R126-DONE を待つ）。試験の中身・引数・時間の上限・基準は変えない。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; L=$S/locks
trap 'echo "PRIO_REG_DONE $(date +%T)"' EXIT
t0=$(date +%s); until grep -aq "B2A_CHAIN_DONE\|GO_B2A_STOP" $S/out/ci4b2a/b2a_chain.out $S/out/go_b2a.out 2>/dev/null; do [ $(( $(date +%s) - t0 )) -ge 86400 ] && { echo "STOP B-2a の列が 24 時間で終わらない"; exit 1; }; sleep 30; done
echo "PRIO_REG_B2A_END $(date +%T)"
python3 -I $S/work/gz_reg.py $S/out/r115 >> $S/out/r115/started.txt 2>&1; echo "PRIO_REG_GZ115 rc=$? $(du -sh $S/out/r115 | cut -f1) free=$(df -h / | tail -1 | awk '{print $4}')"
[ -e $L/pause_reg ] || { echo "STOP 一時停止の印のファイルが無い（だれかが再開した）。先回しはしない"; exit 1; }
for r in r126 r127; do grep -qx "allow $r" $L/pause_reg || echo "allow $r" >> $L/pause_reg; done; echo "PRIO_REG_ALLOW $(grep -c '^allow' $L/pause_reg)"
for q in $(pgrep -f "out/r126/wait_go.sh"); do tr '\0' ' ' < /proc/$q/cmdline | grep -q "^bash $S/out/r126/wait_go.sh" && { kill $q; echo "PRIO_REG_KILL_OLD_WAIT r126 pid $q"; }; done
grep -q "R125-DONE" $S/out/r125/wait_go.out 2>/dev/null && echo "NOTE r125 はもう終わっていた"
grep -q "r126 start" $S/out/r126/wait_go.out 2>/dev/null && { echo "STOP r126 はもう始まっていた"; exit 1; }
{ echo "==> 先回し（ユーザーの指示 2026-12-08。B-2a の T14 の土台）。r125 を待たずに始める $(date +%T)（work/prio/prio_reg.sh）"; echo "r126 start $(date +%T)"; bash $S/out/r126/go.sh; echo "R126-DONE $(date +%T)"; } >> $S/out/r126/wait_go.out 2>&1
echo "PRIO_REG_R126_END $(date +%T)"
