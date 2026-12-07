#!/bin/bash
# 2026-12-07 06:26 O57zc8・headless152h（O57z4＋CI4）。U-2 の見なおし（O57zc7 の写真）の結論 fix を受けて作りなおした：球跡タブの図の向き（打席のあいだ）・CI4 の行の折り返しと首振りの理由の置き場所・分析タブの監査の札の省いた件数と見出し・定義の文の開発用の名前。集計・検査の数え方は変えていない。結果は out/ci4/k。基準は計画のまま。優先なし（先着順）。
# （3行目からは O57zc7 の列の説明を写したもの。版の名前と結果の場所だけ置きかえた。）
# CI4 第1段（2026-12-07 06:02）：F3（分析タブの表）を作りなおした O57zc8 で、まず U-1・P-1（ci4_ui.js）だけを回し、写真を見てから残りの列（ci4_c7a.sh・ci4_c7b.sh）を入れる。
# O57zc5 の F3（セルの中で何でも折り返す）は、列の多い表で数字が1〜3文字ずつに折れて読めなくなった（h_O57zc5_stopped/shots/ci4_plog_320.png）。基準は計画のまま。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; I=$S/out/ci4/k; SV=../work/ci4/in/real_2004_G_O57wa.json
node inputs_protect.js check > $I/inputs_ui.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
echo "==> ui $(date +%T)"; bash heavy.sh browser timeout 7200 node ci4_ui.js $S/out/dot-npb.O57zc8.html $SV $I/ui.json $I/shots > $I/ui.log 2>&1; echo "EXIT ui $?"; grep -a SUMMARY $I/ui.log | tail -1
echo "CI4_C8UI_DONE $(date +%T)"
