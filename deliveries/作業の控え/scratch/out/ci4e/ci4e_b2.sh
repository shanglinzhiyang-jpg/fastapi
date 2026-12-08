#!/bin/bash
# CI4 第2段.1 D-T9 のやりなおし（入力のセーブだけを替える）。列 b の ui2 は、2004年のシーズンが終わったセーブ（S.done 140）を使ったので、
#   2日進めても自分の球団の試合が無く、道具の確かめ (e)「判断のときの事実の数の注が 0 でない」が試されなかった（注は 0 件、recent も変わらない）。
#   試合のあるセーブ（out/r76/pq_state.json：2005年・12 試合済み。state_hash・canvas_qa と同じ入力）で、同じ道具・同じ基準で回す。1回目の結果（out/ci4e/b）は消さない。
#   書いた時刻はファイルの保存の時刻を見ること。重い試験は heavy.sh の先着順。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4e/b2; mkdir -p $H; Z=$S/out/dot-npb.O57ze1.html; ST=$S/out/r76/pq_state.json
node inputs_protect.js check > $H/inputs_b2.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
echo "==> ui2_st $(date +%T)"; CI4_DAYS=2 bash heavy.sh browser timeout 7200 node ci4_ui2.js $Z $ST $H/ui2_st.json $H/shots2 > $H/ui2_st.log 2>&1; echo "EXIT ui2_st $?"
grep -aE "^(PASS|FAIL|INFO) " $H/ui2_st.log | cut -c1-12; grep -a "^days" $H/ui2_st.log | cut -c1-300
echo "CI4E_B2_DONE $(date +%T)"
