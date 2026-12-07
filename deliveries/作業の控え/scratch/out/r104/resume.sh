#!/bin/bash
# r104 の続き：コンテナの再起動（2026-12-07 08時55分ごろ）で止まった試験と、まだ始まっていなかった試験だけを、run.sh・p61.sh と同じコマンドで回す。
# 書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。終わった 26 本（EXIT 0）は回しなおさない。
# 途中で止まった試験の記録（r49_ui・bp4_commit・p61_years）は消さずに *.interrupted_0859 の名前で残した。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
cd $S/harness
H=../out/dot-npb.O57zc9.html HD=../headless152i O=$S/out/r104
echo "r104 resume start $(date -u +%H:%M:%S)（再起動のあとの続き。resume.sh）" >> $O/started.txt
for f in r49_ui.log r49_ui.json r49shots bp4_commit.log bp4_commit.json p61_years.log p61/years p61/years.json; do [ -e $O/$f ] && mv $O/$f $O/$f.interrupted_0859; done
(cd $S/harness && node inputs_protect.js check --restore) > $O/inputs_check_resume.log 2>&1 || { echo "inputs check FAILED（inputs_check_resume.log）" >> $O/started.txt; exit 1; }
t() { local name=$1 to=$2; shift 2; ( bash $S/harness/heavy.sh hl timeout $to "$@" > $O/$name.log 2>&1; echo EXIT $? >> $O/$name.log ); }
tb() { local name=$1 to=$2; shift 2; ( bash $S/harness/heavy.sh browser timeout $to "$@" > $O/$name.log 2>&1; echo EXIT $? >> $O/$name.log ); }
tz() { local name=$1 to=$2; shift 2; ( bash $S/harness/heavy.sh zh timeout $to "$@" > $O/$name.log 2>&1; echo EXIT $? >> $O/$name.log ); }
laneA() {
 tb r49_ui 2000 node r49_ui.js $H $O/r49_ui.json $O/r49shots
 mkdir -p $O/aiuis $O/hrbs $O/hrps $O/hrvs $O/plogs
 tb aiui 2000 node off_aiui.js $H ../cache/o1d_md76.json $O/aiui.json $O/aiuis
 tb hrbat 2000 node off_hrbat.js $H ../cache/o1d_md76.json $O/hrbat.json $O/hrbs
 tb hrp 2000 node off_hrp.js $H ../cache/o1d_md76.json $O/hrp.json $O/hrps
 tb hrvenue 2000 node off_hrvenue.js $H ../cache/o1d_md76.json $O/hrvenue.json $O/hrvs
 tb plog_ui 2000 node plog_ui.js $H ../cache/o1d_md76.json $O/plog_ui.json $O/plogs
}
laneC() {
 t bp4_commit 3000 env BP_MODEL=bp-1.1 node bp4_commit.js $HD ../headless123 ../headless122 ../headless121 $O/bp4_commit.json
 t bp4_tx 2000 node bp4_tx.js $HD $O/bp4_tx.json
 t bp3_unit 1200 node bp3_unit.js $HD $O/bp3_unit.json
 t bp3_cov 1200 node bp3_cov.js $HD $O/bp3_cov.json
 t bp1_unit 1200 node bp1_unit.js $HD $O/bp1_unit.json
 t bp4_season 3600 node bp4_season.js $HD $O/bp4_season.json G 41
 t bp5_map 1200 env BP_MODEL=bp-1.1 BP_MAP_MODEL=bp-1.1 node bp5_map.js $HD $S/work/bp10/r104/map 4
 t bp5_save 1200 node bp5_save.js $HD ../headless132 $S/work/bp10/r104save
 t bp3_shadow 3000 node bp3_shadow.js $HD $O/bp3_shadow.json g2004 1
}
laneP() {
 mkdir -p $O/p61
 tz p61_years 7200 node --expose-gc --max-old-space-size=7000 bp7_years.js ../headless152i $O/p61/years $O/p61/years.json 3 61
 echo P61-DONE > $O/p61_done.txt
}
laneE() {
 mkdir -p $O/p7
 t p7_a2 5400 node p7_a2.js $HD ../headless141 $O/p7/a2 41 3
 t p7_e4 3000 node p7_e4.js $HD $O/p7/e4.json
 t p7_b 5400 node p7_b.js $HD $O/p7/b $O/p7/b.json
 t p7_d 3000 node p7_d.js $HD $O/p7/d.json
 t p7_c 5400 env BP_UNKNOWN=stop node p7_c.js $HD $O/p7/c $O/p7/c.json
 t bp2_api 2400 env BP_UNKNOWN=stop node bp2_api.js $HD ../headless121 $O/bp2_api.json
 t s2_mode 3600 node s2_mode.js $HD $S/work/s3/r104r_mode $O/s2_mode.json 41
 t s2_h1 1800 node s2_h1.js $S/work/s3/r104r_h1 $O/s2_h1.json ../headless141,$HD
 tb s2_open 3600 node s2_open.js ../out/dot-npb.O57w.html $H ../out/r98/p61/three/s0.browser.json ../work/trk/browser.json $O/s2_open.json
 tb mode_restore 7200 node mode_restore.js $HD $H $S/work/s3/r104r_mr $O/mode_restore.json 41 after
}
laneA & laneC & laneP & wait
laneE
echo R101-DONE > $O/done.txt
echo "r104 end $(date -u +%H:%M:%S)（resume.sh のあと）" >> $O/started.txt
