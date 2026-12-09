S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
cd $S/harness
H=../out/dot-npb.O57zh4e.html HD=../headless172e O=$S/out/r137
# r136：PRG2 PRG-2.1 の版 O57zh4b・headless172b（配球の理由の辞書 prg2-d2.1。表示の層だけ）の全体の回帰試験。r135（O57zh3f）と比べる。台本は r135 の写しで、命令の行の版の名前・出力の場所だけを置きかえた（work/mk_reg136.py。下の注は前の回のまま）。
# r137：PRG2 PRG-2.3 の版 O57zh4e・headless172e（配球の理由の辞書 prg2-d2.4。表示の層だけ）の全体の回帰試験。r136（O57zh4b）・r135（O57zh3f）と比べる。台本は r136 の写しで、命令の行の版の名前・出力の場所だけを置きかえた（work/mk_reg137.py。下の注は前の回のまま）。
# 12-09（2回目）：r135 は始まる前に O57zh3f・headless171f（本体B-2a-7＝B-2a-6 ＋ strict の説明を3行に収めた直し）に置きかえた（計画 CI4_BODY_B2a7_PLAN.md T5）。命令の行の O57zh3e→O57zh3f・headless171e→headless171f
# 12-09：r135 は始まる前に O57zh3e・headless171e（本体B-2a-6＝カードの修正＋B-2a-4 の審査の軽い直し）に置きかえた（計画 CI4_BODY_B2a6_PLAN.md T8）。命令の行の O57zh3d→O57zh3e・headless171d→headless171e だけ。
# r135：選手カードの修正3件（得点圏打率のタイル・規定の判定・指標タブの二軍成績。表示だけ。r133 と比べる） の版 O57zh3d・headless171d の全体の回帰試験。r133 と比べる。台本は r115 の写しで、命令の行の版の名前・出力の場所だけを置きかえた（work/mk_reg116.py。下の注は前の回のまま）。書いた時刻はファイルの保存の時刻を見ること。
# r115：CI4 本体A-3 の版 O57zf3・headless152w（本体A-2〔O57zf2〕の審査 A2-T14 の直し：shadow の試合の鍵と1球の鍵に試合ID、取り消しの印に reset の回の番号。ゲームの動きは legacy と同じ）の全体の回帰試験（計画 deliveries/CI4/本体A-3/CI4_BODY_A3_PLAN.md の A3-T11）。r114（O57zf1）と比べる。台本は r114 の写しで、命令の行の版の名前・出力の場所だけを置きかえた（下の注は前の回のまま）。書いた時刻はファイルの保存の時刻を見ること。
# r114：CI4 本体 第A段の版 O57zf1・headless152u（モード legacy／shadow と CIShadow v0。ゲームの動きは legacy と同じ）の全体の回帰試験。r113 と比べる。台本は r110 の写しで、命令の行の版の名前・出力の場所だけを置きかえた（下の注は前の回のまま）。
# r110：CI4 第2段.2b-2 の版 O57ze4・headless152q（O57ze3 ＋ CI4 のモジュールの own の答えの説明と印〔source・cut・gameAsked・gameFound〕と、ヘッドレスの getOwnSignHistory・getOwnBatterySign の誤りの文・種類と README の直し）の全体の回帰試験（計画 work/ci4e/CI4_S2_2b2_PLAN.md の「回帰」）。r109 の写しから版の名前だけを変えた。
# （元の行）r109：CI4 第2段.2b の版 O57ze3・headless152p（O57ze2 ＋ CI4 のモジュールの hlCi4 の読むだけの枝 own と、ヘッドレスの読むだけの命令 getOwnSignHistory・getOwnBatterySign）の全体の回帰試験（計画 work/ci4e/CI4_S2_2b_PLAN.md の回帰）。r108（O57ze2）と比べる。台本は r108 の写しで、命令の行の版の名前だけを置きかえた（下の注は前の回のまま）。
# r108：CI4 第2段.2a の版 O57ze2・headless152o（O57ze1 ＋ CI4 のモジュールの球跡タブ・分析タブの画面の直し）の全体の回帰試験（計画 work/ci4e/CI4_S2_2_PLAN.md の E-T11）。r107（O57ze1）と比べる。台本は r107 のものを sed で版の名前・結果の場所（r107→r108、headless152n→headless152o、O57ze1→O57ze2）だけ置きかえた。下の古い説明の行も置きかえで名前が変わっているので、版の説明はこの行を見ること。書いた時刻はファイルの保存の時刻を見ること。
# 2026-12-07 11時半すぎ：CI4 第1段.3 の版 O57ze2・headless152o に置きかえた（O57zd3 ＋ 画面の行の名前・単位・折り返しの直し。計画 work/ci4d/CI4_S1_3_PLAN.md の C-T10）。O57zd3 では回さない（途中の版）。時刻はファイルの保存の時刻を見ること。
# r108：CI4 第1段.2 の版 O57zd3・headless152l（O57zd1 ＋ CI4 のモジュールの直し。途中の版 O57zd2・headless152k では回さず O57zd3 に置きかえた）の全体の回帰試験。r105（O57zd1）と比べる。台本は r105 のものを、版の名前と結果の場所だけ置きかえた（書いた時刻はファイルの保存の時刻を見ること）。（← 置きかえる前の説明。いまは上の行の O57ze2）
# （次の行は r104 の台本の説明を、置きかえる前のまま写したもの）
# r104（2026-12-07 08:27）：CI4 第1段.1 の版 O57zc9・headless152i（O57zc8 の CI4 のモジュールの画面の部分だけを直した版）の全体の回帰試験。台本は r103 のもので、版の名前・結果の場所（r103→r104）だけ置きかえた。比べる相手は r103。
# （次の行は r103 の台本の説明を、置きかえる前のまま写したもの）
# r103（2026-12-07 06:57）：CI4 第1段の出す版 O57zc8・headless152h（S3.1 の O57z4 ＋ CI4）の全体の回帰試験（CI4 の計画 K-6）。台本は r102（O57z3・headless146）のものを、版の名前と結果の場所だけ置きかえた。比べる相手は r102。
# （次の3行は r102 の台本の説明を、置きかえる前のまま写したもの）
# r102（2026-12-06 23時、復旧後のやりなおし）：S3 の最終版 O57z3・headless146 の全体の回帰試験。r100（O57x）とくらべる。
# 台本は r101z（O57z・headless144）のもの。消える前は O57z で全体を回し、O57z3 は r101f の laneRF で一部だけ回していた。復旧後は最終版で全部を回す。S3 だけの試験は out/r101f
# r101：O57y（修正版 S3：1日の処理を始める前の検査・1日まるごとの取り消し）の全体の回帰試験。r100（O57x）とくらべる。S3 だけの試験（C・B・A・F・E）は out/r101s3（同じ版 c78ad8c193d48f2f）
t() { local name=$1 to=$2; shift 2; ( bash $S/harness/heavy.sh hl timeout $to "$@" > $O/$name.log 2>&1; echo EXIT $? >> $O/$name.log ); }   # r101z：ヘッドレスの試験も heavy.sh を通す（2回目の OOM の教訓）
# 重い試験の同時実行の制限（harness/heavy.sh）：Chromium の試験は tb、大きなメモリのヘッドレスは tz
tb() { local name=$1 to=$2; shift 2; ( bash $S/harness/heavy.sh browser timeout $to "$@" > $O/$name.log 2>&1; echo EXIT $? >> $O/$name.log ); }
tz() { local name=$1 to=$2; shift 2; ( bash $S/harness/heavy.sh zh timeout $to "$@" > $O/$name.log 2>&1; echo EXIT $? >> $O/$name.log ); }
laneA() {
 tb stand 3000 node stand_ui.js $H ../out/dot-npb.O56n.html $O/stand.json $O/standshots
 tb yrv 2000 node yrv_ui.js $H ../out/dot-npb.O56p.html $O/yrv.json $O/yrvshots
 tb tip 2000 node tip_ui.js $H ../out/dot-npb.O56m.html $O/tip.json $O/tipshots
 tb ob8_ui 2000 node ob8_ui.js $H ../work/ob8/ob8.json $O/ob8_ui.json $O/ob8shots
 tb bui 2000 node body_ui.js $H $O/bui.json $O/buis
 tb dbl_ui 2000 node dbl_ui.js $H ../out/dot-npb.O56f.html $O/dbl_ui.json $O/dblshots
 tb r49_ui 2000 node r49_ui.js $H $O/r49_ui.json $O/r49shots
 mkdir -p $O/aiuis $O/hrbs $O/hrps $O/hrvs $O/plogs
 tb aiui 2000 node off_aiui.js $H ../cache/o1d_md76.json $O/aiui.json $O/aiuis
 tb hrbat 2000 node off_hrbat.js $H ../cache/o1d_md76.json $O/hrbat.json $O/hrbs
 tb hrp 2000 node off_hrp.js $H ../cache/o1d_md76.json $O/hrp.json $O/hrps
 tb hrvenue 2000 node off_hrvenue.js $H ../cache/o1d_md76.json $O/hrvenue.json $O/hrvs
 tb plog_ui 2000 node plog_ui.js $H ../cache/o1d_md76.json $O/plog_ui.json $O/plogs
}
laneB() {
 tb kmui 2000 node km_new_ui.js $H $O/kmui.json $O/kmshots
 tb f28 2000 node fix28_ui.js $H $O/f28.json $O/f28s
 tb dhdbl 3000 node off_dhdbl.js $H $O/dhdbl.json $O/dhshots
 tb pq_ui 2000 env PQ_C46=1 node pq_ui.js $H ../out/dot-npb.O56t.html $S/out/r76/pq_state.json $O/pq_ui.json $O/pqshots
 tb obemb 2000 node obemb_ui.js $H ../out/dot-npb.O56r.html $O/obemb.json $O/obembshots
 tb eq10 3000 node off_hl_equiv.js $S/out/dot-npb.O57zh4e.html $S/headless172e $S/work/eq44/start.json 10 $O/eq10.json 7
 tb bp4_ui 2000 node bp4_ui.js $H $O/bp4_ui.json $O/bp4_ui_tx_error.png
}
laneC() {
 t r44_hl 1500 node r44_hl.js $HD ../headless108 $O/r44_hl.json $O/w44
 t r42_hl 1500 env R42_LATER=大久保博元 node r42_hl.js $HD ../headless106 $O/r42_hl.json $O/w42
 t r43_hl 1500 node r43_hl.js $HD ../headless107 $O/r43_hl.json $O/w43
 t r46_hl 2400 node r46_hl.js $HD ../headless110 $O/r46_hl.json
 t r47_hl 2400 node r47_hl.js $HD ../headless111 $O/r47_hl.json
 t r47_real 2400 node r47_real.js $HD $O/r47_real.json
 t r48_hl 2400 node r48_hl.js $HD ../headless111 $O/r48_hl.json
 t bp4_commit 3000 env BP_MODEL=bp-1.1 node bp4_commit.js $HD ../headless123 ../headless122 ../headless121 $O/bp4_commit.json
 t bp4_tx 2000 node bp4_tx.js $HD $O/bp4_tx.json
 t bp3_unit 1200 node bp3_unit.js $HD $O/bp3_unit.json
 t bp3_cov 1200 node bp3_cov.js $HD $O/bp3_cov.json
 t bp1_unit 1200 node bp1_unit.js $HD $O/bp1_unit.json
 t bp4_season 3600 node bp4_season.js $HD $O/bp4_season.json G 41
 t bp5_map 1200 env BP_MODEL=bp-1.1 BP_MAP_MODEL=bp-1.1 node bp5_map.js $HD $S/work/bp10/r137/map 4
 t bp5_save 1200 node bp5_save.js $HD ../headless132 $S/work/bp10/r137save
 t bp3_shadow 3000 node bp3_shadow.js $HD $O/bp3_shadow.json g2004 1
}
laneD() {
 t plog_hl 2400 node plog_hl.js $HD $O/plog_hl.json 30 41 G
 t plog_season 3000 node plog_season.js $HD ../headless126 $O/plog_season.json
 t bp5_season 5400 node bp5_season.js $HD $O/bp5_season.json G 41
 t same_hl 5400 node /home/user/fastapi/.claude/skills/dot-npb-design/scripts/same_hl.js $HD ../headless132
t same_hl_legacy 5400 node $S/harness/same_hl_legacy.js $HD ../headless132   # B-2a-4 計画 §5 D5：新しい版だけ legacy を明示して古い版と比べる
}
laneE() {
 mkdir -p $O/p7
 t p7_a2 5400 node p7_a2.js $HD ../headless141 $O/p7/a2 41 3
 t p7_e4 3000 node p7_e4.js $HD $O/p7/e4.json
 t p7_b 5400 node p7_b.js $HD $O/p7/b $O/p7/b.json
 t p7_d 3000 node p7_d.js $HD $O/p7/d.json
 t p7_c 5400 env BP_UNKNOWN=stop node p7_c.js $HD $O/p7/c $O/p7/c.json
 # 修正版 S2 の試験（計画 U-1〜U-6・L-1〜L-7・7章）
 t bp2_api 2400 env BP_UNKNOWN=stop node bp2_api.js $HD ../headless121 $O/bp2_api.json
 t s2_mode 3600 node s2_mode.js $HD $S/work/s3/r137r_mode $O/s2_mode.json 41
 t s2_h1 1800 node s2_h1.js $S/work/s3/r137r_h1 $O/s2_h1.json ../headless141,$HD
 tb s2_open 3600 node s2_open.js ../out/dot-npb.O57w.html $H ../out/r98/p61/three/s0.browser.json ../work/trk/browser.json $O/s2_open.json
 # モードの復元の再発防止の試験（S2 の計画 8章 M-1〜M-5。legacy・shadow・physics-v1。r101 から毎回）
 tb mode_restore 7200 node mode_restore.js $HD $H $S/work/s3/r137r_mr $O/mode_restore.json 41 after
}
laneA & laneB & laneC & laneD & wait
laneE
echo R101-DONE > $O/done.txt
