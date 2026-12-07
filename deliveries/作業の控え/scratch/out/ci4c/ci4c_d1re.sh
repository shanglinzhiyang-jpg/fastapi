#!/bin/bash
# CI4 第1段.2 B-T7 の足し（O57zd3）：場面 D の前の版 O57zd1 の縦 390 を撮りなおす。書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。
#   わけ：out/ci4b/b/c2shotD の O57zd1 の縦 390 は、試合を始めるときの案内の出る順がちがい（はじめに「試合采配の使い方」が出た）、別の場面（継投が 73 歩目、上原のあと）になった。
#   O57zd1 の縦 320・O57zd3 の縦 390・320 は同じ場面（継投が 42 歩目、木佐貫のあと）。前と後を同じ場面で比べるため、O57zd1 の縦 390 だけを同じ道具・同じセーブ・同じ手順で撮りなおす。元の写真は消さない（別のフォルダ c2shotD_zd1re に撮る）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4c/b; SD=$S/out/ci4/k/c2d_state.json
mkdir -p $H/c2shotD_zd1re
echo "==> c2shotD_zd1re $(date +%T)"
C2_SCENES=D C2_RELIEF=シコースキー,前田 C2_RINN=3 bash heavy.sh browser timeout 3600 node ci4_c2shotR.js $S/out/dot-npb.O57zd1.html $SD $H/c2shotD_zd1re O57zd1 with "" 390x844 2 400 > $H/c2shotD_zd1re.log 2>&1
echo "EXIT c2shotD_zd1re $?"; grep -av '^heavy.sh' $H/c2shotD_zd1re.log | grep -aE 'DONE|ERR|^O57' | tail -3 | cut -c1-260
echo "CI4C_D1RE_DONE $(date +%T)"
