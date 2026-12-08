#!/bin/bash
# CI4 第1段.3 C-T10 の不合格（r105 → r106 で TIP-01・TIP-02 が合格→不合格。24 回のタップのうち 1 回だけ吹き出しが出なかった）を調べる。
#   r106 と同じ道具・同じ引数（tip_ui.js <新> O56m <出力>）で、O57zd4 を 3 回、比べる用に O57zd1（r105 の版）を 1 回まわす。基準は変えない（C-T10 は不合格のまま報告し、原因を書く）。
#   機械が空いた時間の測定（ci4e_p1）が終わってから始める。書いた時刻はファイルの保存の時刻を見ること。重い試験は heavy.sh の先着順。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4d/tip
for i in $(seq 1 1440); do grep -q "CI4E_P1_DONE" $S/out/ci4e/ci4e_p1.out 2>/dev/null && break; sleep 30; done
for k in 1 2 3; do echo "==> tip_O57zd4_$k $(date +%T)"; bash heavy.sh browser timeout 2000 node tip_ui.js ../out/dot-npb.O57zd4.html ../out/dot-npb.O56m.html $H/tip_O57zd4_$k.json $H/shots_O57zd4_$k > $H/tip_O57zd4_$k.log 2>&1; echo "EXIT tip_O57zd4_$k $?"; grep -aE "^(PASS|FAIL) TIP-0[12]" $H/tip_O57zd4_$k.log | cut -c1-12; done
echo "==> tip_O57zd1 $(date +%T)"; bash heavy.sh browser timeout 2000 node tip_ui.js ../out/dot-npb.O57zd1.html ../out/dot-npb.O56m.html $H/tip_O57zd1.json $H/shots_O57zd1 > $H/tip_O57zd1.log 2>&1; echo "EXIT tip_O57zd1 $?"; grep -aE "^(PASS|FAIL) TIP-0[12]" $H/tip_O57zd1.log | cut -c1-12
echo "CI4D_TIP_DONE $(date +%T)"
