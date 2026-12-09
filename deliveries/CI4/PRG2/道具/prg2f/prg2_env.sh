#!/bin/bash
# CI4 PRG2 PRG-2：列の台本が読みこむ共通の値（計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §6・§10 D22）。PRG-1 の prg1_env.sh を写した（prg1_env.sh は変えない）。書いた時刻はファイルの保存の時刻を見ること。
# --- 以下は prg1_env.sh の説明 ---
# 版：O57zh3b・headless171b（prg2-1.1・辞書 prg2-d1。D18 の直し。O57zh3a・headless171a は P1 の不合格〔1035 の区間の関数を呼ぶ〕で正式の試験に使わない）。土台：O57zh2a・headless170a（PRG-0。土台の出力は $S/out/prg2/prg0/t）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
# PRG-2：版 O57zh4・headless172（prg2-2.0・辞書 prg2-d2）。土台 O57zh3b・headless171b（PRG-1。土台の出力は $S/out/prg2/prg1/t）
# 計画 §10 D28（組み立ての前）：土台を本体B-2a-4 の O57zh3c・headless171c にした（新しいゲームの初期値 strict）。BT（state_hash・canvas_qa の土台の出力を使いまわす場所）は B-2a-4 の出力にした。そこに sh_O57zh3c・qa_O57zh3c が無いので、列 C は土台の物を新しく取る
# 計画 §10 D29（組み立ての前）：土台を本体B-2a-6 の O57zh3e・headless171e にした。BT は B-2a-6 の出力（sh_O57zh3e・qa_O57zh3e が無ければ列 C がその場で作る）。
# 計画 §10 D31（組み立ての前）：土台を本体B-2a-7 の O57zh3f・headless171f にした（B-2a-6 の strict の説明の文が窓の 3 行で切れた直し）。BT は B-2a-7 の出力（sh_O57zh3f・qa_O57zh3f が無ければ列 C がその場で作る）。
# 計画 §10 D36（O57zh4 の P8 の不合格のあとの直しの版）：版を O57zh4b・headless172b（コード prg2-2.0・辞書 prg2-d2.1）にした。出力は O57zh4 と分けて $S/out/prg2/prg2b/t（O57zh4 の出力は $S/out/prg2/prg2/t のまま）
# 計画 §10 D40（PRG-2.2。組み立ての前）：版を O57zh4c・headless172c（コード prg2-2.1・辞書 prg2-d2.2・門 版7）にした。土台は O57zh3f・headless171f のまま（P1・P2・P12 の比べは土台とする）。
#   O57zh4b（PRG-2.1）とのちがいは報告で別に見せる。出力は $S/out/prg2/prg2c/t（O57zh4b の出力は $S/out/prg2/prg2b/t のまま）。道具は 道具/prg2c（道具/prg2 の写し。O57zh4b の判定しなおしのため 道具/prg2 は変えない）
# 計画 §10 D42（試験の前）：辞書の dir に 新3（PRG-2.2 の上書きの表と文面）を足した。シーズンの道具はこの並びの TSV と上書きの表を読む。
# 計画 §10 D43（組み立ての前）：版を O57zh4d・headless172d（コード prg2-2.2・辞書 prg2-d2.3・門 版7）にした。O57zh4c は正式の試験の前の確かめで不具合が見つかり、正式の試験に使わない（結果はまだ無いので H・Q は同じ所）。
# 計画 §10 D44（PRG-2.3。組み立ての前）：版を O57zh4e・headless172e（コード prg2-2.3・辞書 prg2-d2.4・門 版7）にした。道具は 道具/prg2d（道具/prg2c の写し。O57zh4d の判定のため 道具/prg2c は変えない）、
#   出力は $S/out/prg2/prg2d/t（O57zh4d の出力は $S/out/prg2/prg2c/t のまま）、組み立ての出力は 結果/prg2d_build。土台（P1・P2・P12 の比べる相手）は O57zh3f・headless171f のまま。
# 計画 §10 D45（PRG-2.4。組み立ての前）：版を O57zh4f・headless172f（コード prg2-2.4・辞書 prg2-d2.5・門 版8）にした。道具は 道具/prg2e（道具/prg2d の写し。O57zh4e の判定のため 道具/prg2d は変えない）、
#   出力は $S/out/prg2/prg2e/t（O57zh4e の出力は $S/out/prg2/prg2d/t のまま）、組み立ての出力は 結果/prg2e_build、辞書の dir に 新5。土台（P1・P2・P12 の比べる相手）は O57zh3f・headless171f のまま。
# 計画 §10 D45 の追記 2（O57zh4f の正式の試験の U の不合格のあと・O57zh4g の組み立ての前）：版を O57zh4g・headless172g（コード prg2-2.4・辞書 prg2-d2.6・門 版8）にした。
#   O57zh4f は納品しない。O57zh4f の途中の出力は $S/out/prg2/prg2e/t_O57zh4f・q_O57zh4f に移した（一部を 結果/prg2_O57zh4f に写した）。O57zh4g の出力は前と同じ $S/out/prg2/prg2e/t・q（空から）。
#   equiv の対照は headless172g0（prg2_ctrl_f0.py で作る。D45b の文面は「足した文面」として対照に入れない）。
# 計画 §10 D46（PRG-2.5。組み立ての前）：版を O57zh4h・headless172h（コード prg2-2.5・辞書 prg2-d2.7・門 版9）にした。道具は 道具/prg2f（道具/prg2e の写し。O57zh4g の判定のため prg2e は変えない）。
#   出力は $S/out/prg2/prg2f/t・q（O57zh4g の出力は $S/out/prg2/prg2e/t のまま）、組み立ての出力は 結果/prg2f_build、辞書の dir に 新6。equiv の対照は headless172h0（prg2_ctrl_g0.py）。
NAME=O57zh4h; HD=headless172h; BN=O57zh3f; BHD=headless171f; BT=$S/out/ci4b2a7/t
H=$S/out/prg2/prg2f/t; Q=$S/out/prg2/prg2f/q; mkdir -p $H $Q
export PRG2_NAME=$NAME PRG2_HD=$HD
P=/home/user/fastapi/deliveries/CI4/PRG2; T=$P/道具/prg2f; T1=$P/道具/prg1; T0=$P/道具/prg0; DICT=$P/辞書/新,$P/辞書/新2,$P/辞書/新3,$P/辞書/新4,$P/辞書/新5,$P/辞書/新6; D=/home/user/fastapi/deliveries/CI4/本体B/道具/b2a/下書き
K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts; ST=$S/out/r76/pq_state.json
F0=$S/out/dot-npb.$BN.html; F1=$S/out/dot-npb.$NAME.html
# D43 の試験の途中（2026-12-09）：列の台本が背景の実行の上限で止められたので、終わった手順を外して続きから回せるよう、run に環境変数 SKIP（手順の名前を空白で区切る）を足した。手順の中身は変えない。
# AI の設定の組（PRG-0 と同じ。AI3b は D14 の直しの組＝捕手の対抗策 2）
AI1='{"batterBrain":1,"pitcherBrain":1,"counterLead":1,"pitchEngine":1}'
AI2='{"batterBrain":1,"pitcherBrain":1,"counterLead":2,"pitchEngine":1}'
AI3b='{"batterBrain":1,"pitcherBrain":2,"counterLead":2,"pitchEngine":1}'
AI4='{"batterBrain":2,"pitcherBrain":2,"counterLead":2,"pitchEngine":1}'
AI5='{"duelLearning":0}'
oth() { pgrep -fa '^bash (\S*/)?heavy\.sh( |$)' | grep -v $$ | wc -l; }
run() { local cls=$1 n=$2 to=$3; shift 3; case " ${SKIP:-} " in *" $n "*) echo "SKIP $n（SKIP で外した。前の回の出力を使う）"; return 0;; esac; echo "==> $n $(date +%T) others=[$(oth)]"; ( cd $S/harness && bash heavy.sh $cls timeout $to "$@" ) > $H/$n.log 2>&1; local rc=$?
  echo "EXIT $n $rc end=$(date +%T) others_end=[$(oth)]"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^PRG2_|^PRG1_|^PRG0_|^PASS|^FAIL|^UNVERIFIED|^SUMMARY|^SAME|^ERR|_DONE|STOP|"hash"' | tail -6 | cut -c1-300; }
