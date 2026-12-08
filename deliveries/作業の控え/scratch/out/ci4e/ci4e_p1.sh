#!/bin/bash
# CI4 第2段.1：P-1（分析タブの欄を開く時間。ci4_ui の元の検査）を、ほかの重い試験が止まった時間に測りなおす。列 b2 の ui2_st（12:15〜12:25、r106 と同時）は描きなおし 101 ms で不合格。
#   第1段.3 の測りなおし（ci4d_p1.sh、O57zd4・O57zd3）が終わってから、(1) ci4_ui.js を O57ze1・本物のセーブ（O57zd4・O57zd3 と同じ入力）で、(2) ci4_ui2.js を O57ze1・試合のあるセーブ・2日進めて（判断のときの事実がある状態）で、1回ずつ。基準は変えない。前の結果は消さない。
#   書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4e/p1; mkdir -p $H; SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; Z=$S/out/dot-npb.O57ze1.html
busy() { pgrep -f "bash .*heavy.sh" > /dev/null; }
echo "==> wait_p1 $(date +%T)"; for i in $(seq 1 1440); do grep -q CI4D_P1_DONE $S/out/ci4d/ci4d_p1.out 2>/dev/null && ! busy && break; sleep 60; done
grep -q CI4D_P1_DONE $S/out/ci4d/ci4d_p1.out || { echo "WAIT 第1段.3 の測りなおしが終わらない"; exit 1; }
b0=$(busy && echo 1 || echo 0); echo "==> ui_O57ze1 $(date +%T)"; timeout 7200 node ci4_ui.js $Z $SV $H/ui_O57ze1.json $H/shots_ui > $H/ui_O57ze1.log 2>&1; echo "EXIT ui_O57ze1 $? busy_before $b0 busy_after $(busy && echo 1 || echo 0)"; grep -aE "^(PASS|FAIL) P-1" $H/ui_O57ze1.log | cut -c1-160
b0=$(busy && echo 1 || echo 0); echo "==> ui2_st_O57ze1 $(date +%T)"; CI4_DAYS=2 timeout 7200 node ci4_ui2.js $Z $ST $H/ui2_st.json $H/shots_ui2 > $H/ui2_st.log 2>&1; echo "EXIT ui2_st_O57ze1 $? busy_before $b0 busy_after $(busy && echo 1 || echo 0)"; grep -aE "^(PASS|FAIL) (P-1|D-T9)" $H/ui2_st.log | cut -c1-160
echo "CI4E_P1_DONE $(date +%T)"
