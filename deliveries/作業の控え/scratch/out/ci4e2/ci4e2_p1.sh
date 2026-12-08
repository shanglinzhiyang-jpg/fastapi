#!/bin/bash
# CI4 第2段.2a：P-1（分析タブの欄を開く時間）を、ほかの重い試験がすべて止まった時間に測りなおす（計画の注：混んだ機械の値は記録だけ、合否は空いた時間の測りなおしで決める）。
#   列 c の ui4_O57ze2（13:22〜13:34、r107 などと同時）は描きなおし 115 ms。基準は変えない。前の結果は消さない。
#   待つもの：2.2a の列すべて（CI4E2_ALL_DONE）、r108 の終わり（R108-DONE）、第1段.3 の TIP の回しなおし（CI4D_TIP_DONE）、そして heavy.sh で動く試験が無いこと。
#   重い試験の確かめは、命令の始めが「bash heavy.sh」または「bash <場所>/heavy.sh」の行だけを見る（第1段.3 の測りなおしで、起こしたシェルの命令の文字に当たった誤りの対策）。
#   直し（2026-12-07）：はじめの版は「^bash heavy.sh」だけで、回帰試験の run.sh が起こす「bash /…/harness/heavy.sh」に当たらなかった（ps で確かめた）。待っているあいだに止めて直した。測る前だったので結果は無い。
#   書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4e2/p1; mkdir -p $H; SV=../work/ci4/in/real_2004_G_O57wa.json; ST=$S/out/r76/pq_state.json; Z=$S/out/dot-npb.O57ze2.html
busy() { pgrep -f "^bash (\S*/)?heavy\.sh( |$)" > /dev/null; }
ready() { grep -q CI4E2_ALL_DONE $S/out/ci4e2/ci4e2_go.out 2>/dev/null && grep -q R108-DONE $S/out/r108/wait_go.out 2>/dev/null && grep -q CI4D_TIP_DONE $S/out/ci4d/tip_re.out 2>/dev/null; }
echo "==> wait $(date +%T)"; for i in $(seq 1 1440); do ready && ! busy && break; sleep 60; done
ready || { echo "WAIT 待つものが終わらない"; exit 1; }
b0=$(busy && echo 1 || echo 0); echo "==> ui_O57ze2 $(date +%T)"; timeout 7200 node ci4_ui.js $Z $SV $H/ui_O57ze2.json $H/shots_ui > $H/ui_O57ze2.log 2>&1; echo "EXIT ui_O57ze2 $? busy_before $b0 busy_after $(busy && echo 1 || echo 0)"; grep -aE "^(PASS|FAIL) " $H/ui_O57ze2.log | cut -c1-160
b0=$(busy && echo 1 || echo 0); echo "==> ui4_st_O57ze2 $(date +%T)"; CI4_DAYS=2 timeout 7200 node ci4_ui4.js $Z $ST $H/ui4_st.json $H/shots_ui4 > $H/ui4_st.log 2>&1; echo "EXIT ui4_st_O57ze2 $? busy_before $b0 busy_after $(busy && echo 1 || echo 0)"; grep -aE "^(PASS|FAIL) " $H/ui4_st.log | cut -c1-160
echo "CI4E2_P1_DONE $(date +%T)"
