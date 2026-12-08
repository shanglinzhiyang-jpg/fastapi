#!/bin/bash
# CI4 PRG2 PRG-0：prg0_q_chain.sh が呼ぶ「静かな時間」の包み（2026-12-08。本体B-2a-3 の計画 CI4_BODY_B2a3_PLAN.md §4 D1・PRG2 の計画 §10 D21）。書いた時刻はファイルの保存の時刻を見ること。
#  r130 が終わったあと、回帰試験の一時停止の印（locks/pause_reg）があるあいだに、次の2つを順に回す（どちらも、ほかの重い試験が 0 本になるのを自分で待ってから測る）：
#   1. 本体B-2a-3 の T12 の測りなおし（道具/b2a3/b2a3_quiet_v2.sh。中央要求禁止の版の確かめを先にする）。出力 out/ci4b2a3/b2a3_quiet_v2.out。
#   2. PRG-0 の P12（もとの prg0_quiet.sh を prg0_quiet_p12.sh に名前を変えた物。中身は同じ）。出力はこの包みの標準出力（prg0_quiet.out）。
#  この包みの終わりの値は 2 の値（prg0_q_chain.sh の PRG0_QC_QUIET_EXIT はこれまでどおり P12 の終わり方）。1 が失敗しても 2 は回す。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
echo "PRG0_WRAP_B2A3_T12R_GO $(date +%T)"
bash /home/user/fastapi/deliveries/CI4/本体B/道具/b2a3/b2a3_quiet_v2.sh > $S/out/ci4b2a3/b2a3_quiet_v2.out 2>&1
echo "PRG0_WRAP_B2A3_T12R_EXIT $? $(date +%T) $(grep -a 'B2A_COMPOSE\|NOT_QUIET' $S/out/ci4b2a3/b2a3_quiet_v2.out | tr '\n' ' ' | cut -c1-200)"
bash $S/work/prg0/run/prg0_quiet_p12.sh
