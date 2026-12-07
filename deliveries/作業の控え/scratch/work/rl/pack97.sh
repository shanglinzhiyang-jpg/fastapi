set -e
# 納品97：直し版 RL1（継投のあと、最初の打者の打席で前の投手の名前・球数が出る不具合）。版は O57zd1・headless152j（O57zc9 ＋ モジュール1つ）。
# 書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。pack96.sh の写しから、版の名前・結果の場所・RL1 の書類を変えた。
# 使い方：bash work/rl/pack97.sh
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
PH=O57zd1; HD=headless152j; W=work/rl; R=out/rl
Z=dot-npb_97_直し版RL1_継投のあとの投手の表示.zip
cp root90/var/$PH/out/manifest.O53.json out/manifest.$PH.json
CI4T="ci4_c2shot.js ci4_c2shot2.js ci4_c2shotR.js ci4_reliefprobe.js rl_probe.js ci4_c2probe.js ci4_fix.js ci4_k1.js ci4_k2.js ci4_k34.js ci4_k4v3.js ci4_ledger.js ci4_memo.js ci4_p2diag.js ci4_p3.js ci4_prof.js ci4_quick.js ci4_real.js ci4_ui.js x_ils1.js x_ils2.js x_ils3.js x_ils4.js x_ils5.js x_ils6.js off_innsave.js"
PH=$PH HD=$HD TESTS="lib.js same_hl.js state_hash.js s3_lib.js heavy.sh inputs_protect.js inputs_scan.js safe_rm.sh mode_restore.js $CI4T" bash tools/pack_off_hl.sh 97 $Z > $W/pack97_1.log 2>&1 || true
D=out/off/97
[ -f $D/dot-npb.html ] || { echo "pack failed"; tail -5 $W/pack97_1.log; exit 1; }
cp $HD/ai-physics.js $D/headless/
# これまでの書類（納品96のものをそのまま）
cp -r out/off/96/物理P0 out/off/96/物理P1 out/off/96/物理P2 out/off/96/物理P3 out/off/96/物理P4 out/off/96/物理P5 out/off/96/物理P6 out/off/96/物理P6.1 out/off/96/物理XBH out/off/96/物理P7 out/off/96/修正50_51 out/off/96/修正版S1_S2_S3 out/off/96/試験の結果 out/off/96/CI4第1段 out/off/96/CI4第1段.1 $D/
# CI4 第1段.1 の報告は最新のもの（全体の回帰試験 r104 の結果を書いたあと）に入れかえる
cp work/ci4/CI4_S1_1_REPORT_draft.md $D/CI4第1段.1/CI4第1段.1_報告.md
if grep -q 'r104 end' out/r104/started.txt 2>/dev/null; then rm -f $D/CI4第1段.1/結果/全体の回帰試験はまだ.txt; mkdir -p $D/CI4第1段.1/結果/r104; (cd out/r104 && find . -type f \( -name '*.json' -o -name '*.log' -o -name '*.out' -o -name '*.md' -o -name '*.txt' -o -name '*.sh' \) -size -3M ! -name '*.save.json' ! -name '*state*.json' ! -name '*.in.json' -print0 | xargs -0 -I{} cp --parents {} $S/$D/CI4第1段.1/結果/r104/) || true; fi
# 直し版 RL1
P=$D/直し版RL1; mkdir -p $P/ソース $P/結果 $P/道具 $P/写真
cp $W/RL1_REPORT_draft.md $P/直し版RL1_報告.md
cp $W/RL_PLAN.md $P/直し版RL1_計画.md
cp $W/tm_O53_99_zzzzzz5relief.js $P/ソース/
cp $R/diff_O57zc9_O57zd1.diff $P/ソース/HTMLの差_O57zc9_O57zd1.diff
cp $R/rl_go.sh $R/rl_a.sh $R/rl_b.sh $R/rl_c.sh $R/rl_a2.sh $R/rl_b2.sh $R/rl_c2.sh $R/rl_d.sh $R/rl_e.sh $R/rl_e2.sh $W/x_ils6_prep.js $W/x_ils6_prep.js.v1_noilsave $R/rl_cmp.py harness/rl_probe.js $P/道具/
cp $R/*.out $P/結果/ 2>/dev/null || true
copyres() { local src=$1 dst=$2; mkdir -p $dst; (cd $src && find . -type f \( -name '*.json' -o -name '*.log' -o -name '*.out' -o -name '*.md' -o -name '*.diff' -o -name '*.sh' -o -name '*.txt' \) -size -3M ! -path '*_tmp/*' ! -path './a/w_is/*' ! -name '*.save.json' ! -name '*state*.json' ! -name '*.in.json' -print0 | xargs -0 -I{} cp --parents {} $S/$dst/) || true; }
copyres $R $P/結果
[ -d $R/b/probe ] && cp $R/b/probe/*_R*.png $P/写真/ 2>/dev/null || true
[ -f $R/b/rl_R3_before_after.png ] && cp $R/b/rl_R3_before_after.png $P/写真/ || true
[ -d out/r105 ] && grep -q 'r105 end' out/r105/started.txt 2>/dev/null && { mkdir -p $P/結果/r105; (cd out/r105 && find . -type f \( -name '*.json' -o -name '*.log' -o -name '*.out' -o -name '*.md' -o -name '*.txt' -o -name '*.sh' \) -size -3M ! -name '*.save.json' ! -name '*state*.json' ! -name '*.in.json' -print0 | xargs -0 -I{} cp --parents {} $S/$P/結果/r105/) || true; } || printf '%s\n' "この版の全体の回帰試験（r105）は、この zip を作った時点（$(date +%H:%M)）でまだ終わっていませんでした（報告を見ること）。" > $P/結果/全体の回帰試験はまだ.txt
cp out/rerun/NOTES.md $P/結果/試験の進め方の記録.md
cat > $D/はじめに読んでください.txt <<'EOF2'
納品97：直し版 RL1（継投のあと、最初の打者の打席で前の投手の名前・球数が出る不具合を直した版）
- 遊ぶ版：dot-npb.html（O57zd1）。納品96（O57zc9）に、生中継の表示を直すモジュールを1つ足した版です。試合の処理・1035・乱数・セーブの形は変えていません（試験で確かめました）。
- ヘッドレス：headless/（headless152j）。
- 報告：直し版RL1/直し版RL1_報告.md（合格・不合格・未確認をすべて書きました）。計画と合格の基準：直し版RL1/直し版RL1_計画.md（試験の前に書いたもの）。
- 写真：直し版RL1/写真（継投のあと1段目・3段目の球跡タブ。O57zc9 が前、O57zd1 が後）。
- CI4 第1段・第1段.1 の書類も入っています（納品95・96 と同じもの。第1段.1 の報告は全体の回帰試験 r104 の結果を書いたもの）。
EOF2
(cd $D && sha256sum dot-npb.html headless/*.js headless/*.mjs > SHA256SUMS.txt)
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
ls -la out/off/$Z; du -sh $D $P
grep -o "\"output_sha256\": \"[a-f0-9]*\"" out/manifest.$PH.json
