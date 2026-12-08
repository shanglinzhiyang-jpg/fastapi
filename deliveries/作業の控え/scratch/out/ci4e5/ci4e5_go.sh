#!/bin/bash
# CI4 第2段.2b-3 の列（a：ヘッドレス、b：ブラウザ）をまとめて始める。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/out/ci4e5
echo "ci4e5 start $(date +%T)"
bash ci4e5_a.sh > ci4e5_a.out 2>&1 & sleep 20; bash ci4e5_b.sh > ci4e5_b.out 2>&1 & wait
echo "CI4E5_ALL_DONE $(date +%T)"
