#!/bin/bash
# 2026-12-07 O57zd3 の写し（ci4b_*.sh から版の名前・結果の場所 out/ci4c・モジュールの場所 mods_d3 だけを変えた）。O57zd2 の試験の途中で、B-8(a) の折り返しの続きを足した版（計画の §4）。書いた時刻はファイルの保存の時刻を見ること。
# CI4 第1段.2 B-T7 の足し：B-2 の行（作戦・手動で決めた球）の写真。書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。
#   計画の B-T7「B-2 の行は forced の球の写真で確かめる（場面が見つからなければ未確認）」のため、場面 A・B・C・D には forced の球が無かったので足した。
#   道具 work/ci4b/ci4_c2shotF.js（ci4_c2shot2.js の写し。利用者が配球サインをタップしたのと同じ処理を1回だけ行い、場面 F・G を写す）。O57zd1（前）と O57zd3（後）で同じセーブ・同じ手順。
#   重い試験は heavy.sh の先着順。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4c/b; mkdir -p $H; ST=$S/out/r76/pq_state.json
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -av '^heavy.sh' $H/$n.log | grep -aE '^SUMMARY|DONE|ERR|^O57' | tail -3 | cut -c1-260; }
# 前の版 O57zd1 の写真は、O57zd2 の試験（out/ci4b/b）で同じ道具・同じセーブ・同じ手順で撮ったものを写して使う（同じ版なので撮りなおさない）
mkdir -p $H/c2shotF; cp $S/out/ci4b/b/c2shotF/O57zd1* $H/c2shotF/
for v in O57zd3; do run browser c2shotF_$v 4800 node $S/work/ci4b/ci4_c2shotF.js $S/out/dot-npb.$v.html $ST $H/c2shotF $v with "" 390x844,320x640 2 400; done
echo "CI4C_F_DONE $(date +%T)"
