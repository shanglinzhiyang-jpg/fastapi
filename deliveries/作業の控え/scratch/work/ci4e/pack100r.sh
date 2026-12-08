set -e
# pack100r.sh：pack100.sh の写し。r107（D-T11）の結果を入れて本体の zip だけを作りなおす（写真の zip 100a〜は変わらないので作らない）。書いた時刻はファイルの保存の時刻を見ること。
# 納品100：CATCHER INTELLIGENCE 4.0 第2段.1（判断のときの事実だけで理由を確かめる深い検査〔候補1〕と、分析タブの見なおしの指摘の直し）。
# 版は O57ze1・headless152n（納品99の O57zd4・headless152m に、CI4 のモジュール tm_O53_99_zzci4a.js の直しだけを足した版）。
# 書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。work/ci4d/pack99.sh の写しから、版の名前・結果の場所・第2段.1 の書類を変えた。
# 写真は GitHub の1ファイル 100MB の上限のため、ファイルごとに 85MB までの束に分けて、納品100a・100b・… の zip にする。
# これまでの書類は out/off/99 から写す（先に pack99.sh を回しておく）。
# 使い方：bash work/ci4e/pack100.sh
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
REPO=/home/user/fastapi/deliveries/CI4/第2段.1
PH=O57ze1; HD=headless152n; W=work/ci4e; R=out/ci4e
Z=dot-npb_100_CI4第2段.1_判断のときの事実で確かめる検査と分析タブ.zip
cp root90/var/$PH/out/manifest.O53.json out/manifest.$PH.json
CI4T="ci4_c2shot.js ci4_c2shot2.js ci4_c2shotR.js ci4_reliefprobe.js rl_probe.js ci4_c2probe.js ci4_fix.js ci4_fix2.js ci4_k1.js ci4_k2.js ci4_k34.js ci4_k4v3.js ci4_ledger.js ci4_memo.js ci4_p2diag.js ci4_p3.js ci4_prof.js ci4_quick.js ci4_real.js ci4_ui.js ci4_ui2.js ci4_ui3.js x_ils1.js x_ils2.js x_ils3.js x_ils4.js x_ils5.js x_ils6.js off_innsave.js tip_ui.js"
PH=$PH HD=$HD TESTS="lib.js same_hl.js state_hash.js s3_lib.js heavy.sh inputs_protect.js inputs_scan.js safe_rm.sh mode_restore.js $CI4T" bash tools/pack_off_hl.sh 100 $Z > $W/pack100_1.log 2>&1 || true
D=out/off/100
[ -f $D/dot-npb.html ] || { echo "pack failed"; tail -5 $W/pack100_1.log; exit 1; }
cp $HD/ai-physics.js $D/headless/
# これまでの書類（納品99のものをそのまま）
for d in 物理P0 物理P1 物理P2 物理P3 物理P4 物理P5 物理P6 物理P6.1 物理XBH 物理P7 修正50_51 修正版S1_S2_S3 試験の結果 CI4第1段 CI4第1段.1 CI4第1段.2 CI4第1段.3 直し版RL1; do cp -r out/off/99/$d $D/; done
# CI4 第2段.1
P=$D/CI4第2段.1; mkdir -p $P/ソース $P/結果 $P/道具 $P/審査
cp "$REPO/CI4第2段.1_報告.md" $P/CI4第2段.1_報告.md
cp $W/CI4_S2_PLAN.md $P/CI4第2段_計画.md
cp "$REPO/CI4_TEST_LEDGER_第2段.1.tsv" $P/
cp $W/mods_e1/tm_O53_99_zzci4a.js $P/ソース/
cp $R/diff_O57zd4_O57ze1.diff $P/ソース/HTMLの差_O57zd4_O57ze1.diff
diff -u work/ci4d/mods_d4/tm_O53_99_zzci4a.js $W/mods_e1/tm_O53_99_zzci4a.js > $P/ソース/モジュールの差_O57zd4_O57ze1.diff || true
cp work/ci4/build_O57ze1.log $P/結果/build_O57ze1.log
mkdir -p $P/結果/分析; cp $W/applicable_check.txt $W/condexpr.txt $P/結果/分析/
cp $W/fix21.py $W/audcmp2.py $W/applicable_check.py $W/condexpr.py $W/pack100.sh harness/ci4_ui2.js harness/ci4_ui3.js harness/ci4_fix2.js $P/道具/
# 審査（D-T10）：審査役の返事（そのまま）と渡した指示・表
cp $W/review/U-2_D-T10_O57ze1.md $P/審査/
cp $W/review/prompt.txt $P/審査/審査役への指示.txt
cp $W/review/mkdata.py $P/審査/表を作った道具_mkdata.py
for f in $W/review/data/*.md; do cp $f $P/審査/渡した表_$(basename $f); done
# 結果（写真・大きいセーブ・写しは入れない）
copyres() { local src=$1 dst=$2; mkdir -p $dst; (cd $src && find . -type f \( -name '*.json' -o -name '*.log' -o -name '*.out' -o -name '*.md' -o -name '*.diff' -o -name '*.sh' -o -name '*.txt' -o -name '*.py' \) -size -3M ! -path '*_tmp/*' ! -name '*.save.json' ! -name '*state*.json' ! -name '*.in.json' -print0 | xargs -0 -I{} cp --parents {} $S/$dst/) || true; }
copyres $R $P/結果
cp out/rerun/NOTES.md $P/結果/試験の進め方の記録.md
if grep -q 'r107 end' out/r107/started.txt 2>/dev/null; then mkdir -p $P/結果/r107; (cd out/r107 && find . -type f \( -name '*.json' -o -name '*.log' -o -name '*.out' -o -name '*.md' -o -name '*.txt' -o -name '*.sh' \) -size -3M ! -name '*.save.json' ! -name '*state*.json' ! -name '*.in.json' -print0 | xargs -0 -I{} cp --parents {} $S/$P/結果/r107/) || true
else printf '%s\n' "この版の全体の回帰試験（r107、D-T11）は、この zip を作った時点（$(date +%H:%M)）でまだ終わっていませんでした（報告を見ること）。" > $P/結果/全体の回帰試験はまだ.txt; fi
grep -q CI4E_P1_DONE $R/ci4e_p1.out 2>/dev/null || printf '%s\n' "P-1（欄を開く時間）の機械が空いた時間の測りなおし（ci4e_p1.sh）は、この zip を作った時点（$(date +%H:%M)）でまだ終わっていませんでした（報告を見ること）。" > $P/結果/P-1の測りなおしはまだ.txt
cat > $D/はじめに読んでください.txt <<'EOF2'
納品100：CATCHER INTELLIGENCE 4.0 第2段.1（理由を「判断のときの事実」だけで確かめる深い検査と、分析タブの見なおしの指摘の直し）
- 遊ぶ版：dot-npb.html（O57ze1）。納品99（O57zd4）の CI4 のモジュールに、理由の深い検査（読むだけ・セーブしない）と、AI戦略 → 配球分析 の「配球の監査」の4つの欄の直しを足した版です。試合の処理・1035・乱数・セーブの形は変えていません（試験で確かめました。報告を見ること）。
- ヘッドレス：headless/（headless152n）。
- 報告：CI4第2段.1/CI4第2段.1_報告.md（合格・不合格・未確認をすべて書きました。D-T2 一部不合格があり、全体の回帰試験 D-T11〔r107〕は基準どおり不合格：合否が変わった 4 は、前の r106 だけで出た選手カードの吹き出しの試験 TIP-01・02 の不合格が合格にもどったもの。新しい不合格 0）。計画と合格の基準：CI4第2段.1/CI4第2段_計画.md（試験の前に書いたもの）。
- これまでの書類（CI4 第1段〜第1段.3、直し版 RL1 など）も入っています。
- 写真は納品100a 以降の zip に分けました（GitHub の1ファイル 100MB の上限のため）。
EOF2
(cd $D && sha256sum dot-npb.html headless/*.js headless/*.mjs > SHA256SUMS.txt)
NG=$(ls /home/user/fastapi/deliveries/dot-npb_100?_CI4第2段.1_写真*.zip | wc -l)
printf '%s\n' "CI4 第2段.1 の写真は、納品100a〜（deliveries/dot-npb_100a_CI4第2段.1_写真1.zip ほか、全部で $NG 個）にあります。中身の分け方は各 zip の「はじめに読んでください.txt」。" > $P/結果/写真はこちら.txt
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
sz=$(stat -c %s out/off/$Z); [ $sz -lt 95000000 ] || echo "TOO_BIG $Z $sz"; ls -la out/off/$Z | awk '{print $5, $9}'
grep -o "\"output_sha256\": \"[a-f0-9]*\"" out/manifest.$PH.json
