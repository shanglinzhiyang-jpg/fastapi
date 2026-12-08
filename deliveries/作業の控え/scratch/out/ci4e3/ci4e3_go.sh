#!/bin/bash
# CI4 第2段.2b の列（a：ヘッドレス、b：ブラウザ）をまとめて始める。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/out/ci4e3
echo "ci4e3 start $(date +%T)"
bash ci4e3_a.sh > ci4e3_a.out 2>&1 & sleep 20; bash ci4e3_b.sh > ci4e3_b.out 2>&1 & wait
echo "CI4E3_ALL_DONE $(date +%T)"
