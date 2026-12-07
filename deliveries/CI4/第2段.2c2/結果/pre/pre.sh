#!/bin/bash
# CI4 第2段.2c-2 の §4：組み立ての前に、もと（O57zf2）だけで ci4k_ui7.js を回して、左の列の値を計画に書く（判定には使わない）。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4k/pre
node inputs_protect.js check > $H/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
for k in 1 2; do echo "==> pre_$k $(date +%T)"; CI4_DAYS=2 bash heavy.sh browser timeout 1800 node ../work/ci4k/ci4k_ui7.js $S/out/dot-npb.O57zf2.html $S/out/r76/pq_state.json $H/pre_O57zf2_$k.json $H/shots_$k > $H/pre_$k.log 2>&1; echo "EXIT pre_$k $?"; done
echo "CI4K_PRE_DONE $(date +%T)"
