#!/bin/bash
# CI4 第2段.2c-2 の列（a：ヘッドレス、b：ブラウザ）をまとめて始める。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/out/ci4c2
echo "ci4c2 start $(date +%T)"
bash ci4c2_a.sh > ci4c2_a.out 2>&1 & sleep 20; bash ci4c2_b.sh > ci4c2_b.out 2>&1 & wait
echo "CI4C2_ALL_DONE $(date +%T)"
