#!/bin/bash
# 2026-12-07 07:56 2回目（この時刻は、はじめ手で「08:12」と書いていたのを、実行の記録 ci4_c9d.out の始まりの時刻で直した）：1回目（c2shotD_try1_試合が始まらなかった）は、試合の前に「球界シナリオ」の画面が先に出て試合采配の作戦ボードが出ず、試合が1球も始まらなかった（道具の不具合。ci4_c2shotR.js を直した）。
# 2026-12-07 07:26 （この時刻も、はじめ手で「07:42」と書いていたのを、1回目の実行の記録 ci4_c9d_try1.out の始まりの時刻 07:26:03 で直した）場面 D（要求≠最初のサイン、または最初のサインが投手）の写真を、O57zc9 でもう一度さがす。合否なし（写真と記録だけ）。
# 前の2回：pq_state の試合（248 球）では、投手主導の投手が投げず、場面 D が出なかった。2004年 巨人のセーブ（ci4_c8d.sh）は「400 球進めて出なかった」と書いていたが、まちがい：写真の道具の不具合で試合が1球も始まっていなかった（2026-12-07 07:57 に訂正。納品95の報告 §3.3 の U-1）。
# 今回は、2004年 巨人のセーブ（ci4_c8d.sh で取り出した state の写し k/c2d_state.json。試験の入力のファイルは変えない）で試合を始め、
#   3回以降のこちらの守備で、試合采配の「継投」の指示（lvPickPitcher → 投手を選ぶ画面）から投手主導の救援（シコースキー、いなければ前田）を選ぶ（harness/ci4_c2shotR.js）。
#   利用者が「継投」を押して投手を選ぶのと同じ道。セーブの値は書きかえない。CI4 なし（O57z4）も同じ球の番号で同じ手順で写す。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4/m; SD=$S/out/ci4/k/c2d_state.json; Z=$S/out/dot-npb.O57zc9.html
mkdir -p $H
node inputs_protect.js check > $H/inputs_d.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
sha256sum $SD > $H/c2d_state.sha; diff <(cut -d' ' -f1 $S/out/ci4/k/c2d_state.sha | tail -1) <(cut -d' ' -f1 $H/c2d_state.sha) > /dev/null && echo "state same as k/" || echo "state sha differs from k/ (see c2d_state.sha)"
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -aE '^O57|DONE' $H/$n.log | tail -3; }
export C2_SCENES=D C2_RELIEF=シコースキー,前田 C2_RINN=3
run browser c2shotD_O57zc9 3600 node ci4_c2shotR.js $Z $SD $H/c2shotD O57zc9 with "" 390x844,320x640 2 400
run browser c2shotD_O57z4 3600 node ci4_c2shotR.js $S/out/dot-npb.O57z4.html $SD $H/c2shotD O57z4 without $H/c2shotD/O57zc9.json 390x844,320x640 2 400
echo "CI4_C9D_DONE $(date +%T)"
