#!/bin/bash
# PRG-2.5（O57zh4h）の P12 を静かな時間に回す順番の台本（計画 §10 D46 の P12。prg2_q_chain_g.sh の写し。書いた時刻はファイルの保存の時刻を見ること）。
# 列 C（ui 1 回目まで）・ui の 2・3 回目（prg2_ui_rest.sh）が全部終わるのを待ってから、prg2_quiet.sh（道具/prg2f）を回す。
# r138（PRG-2.4 の全体の回帰試験）はもう終わっている（R138-DONE）ので、待つ条件から外した。r139 が先に始まっていたら、prg2_quiet.sh が heavy.sh の予算の印で新しい重い試験を止め、いま動いている物が終わってから測る。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
H=$S/out/prg2/prg2f/t; Q=$S/out/prg2/prg2f/q
until grep -q PRG2_LANE_C_DONE $H/lane_c.out 2>/dev/null && grep -q PRG2_UI_REST_DONE $H/ui_rest.out 2>/dev/null; do sleep 30; done
echo "PRG2_Q_CHAIN_START $(date +%T)"
bash /home/user/fastapi/deliveries/CI4/PRG2/道具/prg2f/prg2_quiet.sh
echo "PRG2_Q_CHAIN_END $(date +%T)"
