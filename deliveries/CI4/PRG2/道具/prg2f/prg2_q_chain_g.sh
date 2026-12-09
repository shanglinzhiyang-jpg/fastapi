#!/bin/bash
# PRG-2.4（O57zh4g）の P12 を静かな時間に回す順番の台本（計画 §10 D45 の P12。書いた時刻はファイルの保存の時刻を見ること）。
# 列 C（ui 1 回目まで）・ui の 2・3 回目（prg2_ui_rest.sh）・r137（PRG-2.3 の全体の回帰試験）が全部終わるのを待ってから、prg2_quiet.sh を回す。
# prg2_quiet.sh は heavy.sh の予算の印を置いて新しい重い試験を止め、いま動いている物が終わってから測る（r138 の最初の 1 本が先に始まっていたら、それが終わるのを待つ）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
H=$S/out/prg2/prg2e/t; Q=$S/out/prg2/prg2e/q
until grep -q PRG2_LANE_C_DONE $H/lane_c.out 2>/dev/null && grep -q PRG2_UI_REST_DONE $H/ui_rest.out 2>/dev/null && grep -q R137-DONE $S/out/r137/wait_go.out 2>/dev/null; do sleep 30; done
echo "PRG2_Q_CHAIN_START $(date +%T)"
bash /home/user/fastapi/deliveries/CI4/PRG2/道具/prg2e/prg2_quiet.sh
echo "PRG2_Q_CHAIN_END $(date +%T)"
