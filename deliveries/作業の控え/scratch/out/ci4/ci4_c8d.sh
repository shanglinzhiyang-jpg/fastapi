#!/bin/bash
# 2026-12-07 06:46 場面 D（要求≠最初のサイン）の写真をさがす（U-2 の見なおしの指摘2）。合否なし（写真と記録だけ）。
# pq_state の試合（c2shot2_O57zc8、248 球）では場面 D が一度も出なかった。1035 の処理（leadDecision → duelNegotiate／leadNegotiate → finalNegotiate）を読むと、
#   要求（audit.requested＝1035 の1位）と最初のサイン（audit.initial）がちがうのは、投手主導（hkOf＝'P'：技巧と野球脳の平均 62 以上かつ 28 歳以上、または設定）の投手が
#   自分で最初のサインを出したときだけ（source 'P'）。pq_state の試合にはその投手が出なかった。
# 2004年 巨人のセーブ（work/ci4/in/real_2004_G_O57wa.json、ヘッドレスのセーブの形）には投手主導の救援が2人（シコースキー・前田 幸長）いるので、
#   その state（中身の state だけ取り出した写し。試験の入力のファイルは変えない）から1試合を写す。ゲームの処理・乱数は変えない。救援が出なければ場面 D は撮れない（そのとおり書く）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4/k; SV=../work/ci4/in/real_2004_G_O57wa.json; Z=$S/out/dot-npb.O57zc8.html
node inputs_protect.js check > $H/inputs_d.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
python3 -I -c "import json,sys; d=json.load(open(sys.argv[1])); json.dump(d['state'],open(sys.argv[2],'w'),ensure_ascii=False)" $SV $H/c2d_state.json || { echo "EXIT extract FAIL"; exit 1; }
sha256sum $SV $H/c2d_state.json > $H/c2d_state.sha
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -aE '^SUMMARY|DONE' $H/$n.log | tail -1; }
export C2_SCENES=D
run browser c2shotD_O57zc8 3600 node ci4_c2shot2.js $Z $H/c2d_state.json $H/c2shotD O57zc8 with "" 390x844,320x640 2 400
run browser c2shotD_O57z4 3600 node ci4_c2shot2.js $S/out/dot-npb.O57z4.html $H/c2d_state.json $H/c2shotD O57z4 without $H/c2shotD/O57zc8.json 390x844,320x640 2 400
echo "CI4_C8D_DONE $(date +%H:%M)"
