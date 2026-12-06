#!/bin/bash
# CI4 のモジュールを部品から組み立てる（core＝集計・検査・ヘッドレスの入口、memo＝集計のメモ（P-1）、trk＝生中継の球跡タブ、aud＝AI戦略の監査の欄）
# build_mod.sh [出力のモジュールのフォルダ（既定 mods_c1）]
cd "$(dirname "$0")"; D=${1:-mods_c1}; cat src/core_ci4.js <(echo) src/memo_ci4.js <(echo) src/trk_ci4.js <(echo) src/aud_ci4.js > $D/tm_O53_99_zzci4a.js && node --check $D/tm_O53_99_zzci4a.js && echo ASSEMBLED $D
