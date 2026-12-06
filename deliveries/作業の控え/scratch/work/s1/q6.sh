#!/bin/bash
# S1：zh_a3 が 20:38 に node のヒープの上限（約 8 GB）で止まった（EXIT 134。legacy は全部・shadow は Z-5 lru3000 まで。1つのプロセスでエンジンを約40個作ったため）。
# 足りない physics-v1 と、最後に走る Z-1（純粋さ）を、physics-v1 だけのプロセスで走らせる（zh_a4）。shadow は zh_a2 で終わっている。heavy.sh zh を通す（優先なし）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; T=$S/work/s1/t
echo "==> zh_a4 $(date +%T)"; bash heavy.sh zh timeout 7200 node s1_zh.js ../headless141a $T/zh_a4 $T/zh_a4.json 30 physics-v1 > $T/zh_a4.log 2>&1; echo "EXIT zh_a4 $?"; grep -c '^PASS' $T/zh_a4.log; grep -aE '^FAIL|^ERR|heap out' $T/zh_a4.log | head -3
echo "S1_ZH4_DONE $(date +%T)"
