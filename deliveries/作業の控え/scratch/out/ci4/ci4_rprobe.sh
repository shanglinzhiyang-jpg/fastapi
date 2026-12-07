#!/bin/bash
# 2026-12-07 08:18 継投のあとの打席の投手の食いちがいを調べる（ci4_reliefprobe.js）。O57zc9 と O57z4（CI4 なし）で、同じセーブ・同じ手順。縦 390 だけ。合否なし。
# 2026-12-07 08:18 C2_SCENES を空にすると既定の A,B,C,D になって写真を撮り、場面がそろうと止まるので、無い場面の名前 X にした（1回目 ci4_rprobe_try1.out は止めた）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4/m/rprobe; mkdir -p $H; ST=$S/out/ci4/k/c2d_state.json
for v in O57zc9 O57z4; do echo "==> $v $(date +%T)"; C2_SCENES=X C2_RELIEF=シコースキー,前田 C2_RINN=3 bash heavy.sh browser timeout 1500 node ci4_reliefprobe.js $S/out/dot-npb.$v.html $ST $H $v with "" 390x844 1 200 > $H/$v.log 2>&1; echo "EXIT $v $?"; tail -1 $H/$v.log; done
echo "CI4_RPROBE_DONE $(date +%T)"
