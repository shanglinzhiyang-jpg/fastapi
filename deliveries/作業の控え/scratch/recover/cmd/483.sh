kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; P="node inputs_protect.js add"
$P ../out/r76/pq_state.json save "node pq_gen.js ../headless106 ../out/r76/pq_state.json（出力 {\"y0\":2004,\"y\":2005,\"done\":12,\"adv\":true,\"years\":[\"2004\",\"2005\"],\"recent\":3}。2026-12-06 に作りなおして同じ出力を確かめた）" "pq_ui・p7_e・canvas_qa_p7・S1 Z-9"
$P ../cache/o1d_md76.json save "古い回帰試験の道具（run_all*.sh）が作ったもの。今の道具での作りなおし方は未確認。保管の写しから戻す" "aiui・hrbat・hrp・hrvenue・plog_ui"
$P ../out/r98/p61/three/s0.browser.json save "回帰試験 r98 の bp7_three.js が作ったもの（BP7-53 のブラウザのセーブ）。同じ版で bp7_three.js を走らせると作られる（同じ中身になるかは未確認）" "s2_open（L-1・U-4 など）"
$P ../work/bp7/fx/set_final.json data "物理 P7 の作業で作った校正の組。作った道具は未確認。保管の写しから戻す" "p61_acc（bp7_acc.js）"
$P ../work/eq44/start.json save "修正44 のときの作業で作ったセーブ。作った道具は未確認。保管の写しから戻す" "eq10（off_hl_equiv.js）"
$P ../work/ob8/ob8.json data "ob8_hl.js が作る（OB の試験の記録）" "ob8_ui"
$P ../work/trk/browser.json save "ブラウザ版の形の古いセーブ（2026-12-01）。作った道具は未確認。保管の写しから戻す" "s2_open（OLD）"
for f in r47.save.json r46.save.json r48_old.save.json; do $P ../out/r98/$f save "回帰試験 r98 の ${f%%.*}_hl.js（r47_hl・r46_hl・r48_hl）が出力のフォルダに作ったもの" "S1 B-4（s1_b4.js）"; done
for f in old_O57d.json phys_d3.json shadow_O57e.json; do $P ../out/r98/bp4_tmp/$f save "回帰試験 r98 の bp4_commit.js・bp2_api.js が作ったもの" "S1 B-4（s1_b4.js）"; done
$P ../work/bp10/r98save/old_physics-v1.json save "回帰試験 r98 の bp5_save.js が作ったもの" "S1 B-4（s1_b4.js）"
for v in O56f O56m O56n O56p O56r O56t O57w O57x; do $P ../out/dot-npb.$v.html html "その版のモジュールのフォルダから rb.sh（build.py）で作った HTML。納品 zip との対応は未確認。保管の写しから戻す" "比べる相手（前の版）"; done
for h in headless106 headless107 headless108 headless110 headless111 headless121 headless122 headless123 headless126 headless132 headless140 headless141 headless141a headless141b headless142; do $P ../$h headless "その版の HTML から headless-build.js で取り出したエンジンと、その時のヘッドレスの道具。写しは作っていない（HTML が残っていれば作りなおせるが、元の HTML がそろっているかは未確認）" "比べる相手（前の版）"; done
node inputs_protect.js check; du -sh $S/inputs