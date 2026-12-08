#!/bin/bash
# CI4 第2段.2b-2 の列（a：ヘッドレス、b：ブラウザ）をまとめて始める。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/out/ci4e4
echo "ci4e4 start $(date +%T)"
bash ci4e4_a.sh > ci4e4_a.out 2>&1 & sleep 20; bash ci4e4_b.sh > ci4e4_b.out 2>&1 & wait
echo "CI4E4_ALL_DONE $(date +%T)"
