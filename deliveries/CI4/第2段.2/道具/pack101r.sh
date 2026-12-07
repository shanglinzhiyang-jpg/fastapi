set -e
# pack101r.sh：pack101.sh の写し。r108（E-T11）と P-1 の測りなおしの結果を入れて、本体の zip だけを作りなおす（写真の zip 101a〜は変わらないので作らない）。書いた時刻はファイルの保存の時刻を見ること。
# 納品101：CATCHER INTELLIGENCE 4.0 第2段.2a（球跡タブの十字の凡例〔第1段.3 C-T9 の中の指摘〕・※の注・守る言葉の途中で折らない・リードの型の見出し・分析タブの名前を折らない）。
# 版は O57ze2・headless152o（納品100の O57ze1・headless152n に、CI4 のモジュール tm_O53_99_zzci4a.js の画面の直しだけを足した版）。
# 書いた時刻はファイルの保存の時刻を見ること（手で時刻を書かない）。work/ci4e/pack100.sh の写しから、版の名前・結果の場所・第2段.2a の書類を変えた。
# 写真は GitHub の1ファイル 100MB の上限のため、ファイルごとに 85MB までの束に分けて、納品101a・101b・… の zip にする。
# これまでの書類は out/off/100 から写す（先に pack100.sh を回しておく）。
# 使い方：bash work/ci4e/pack101.sh
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S
REPO=/home/user/fastapi/deliveries/CI4/第2段.2
PH=O57ze2; HD=headless152o; W=work/ci4e; R=out/ci4e2
Z=dot-npb_101_CI4第2段.2a_十字の凡例と球跡タブの直し.zip
cp root90/var/$PH/out/manifest.O53.json out/manifest.$PH.json
CI4T="ci4_c2shot.js ci4_c2shot2.js ci4_c2shotR.js ci4_reliefprobe.js rl_probe.js ci4_c2probe.js ci4_fix.js ci4_fix2.js ci4_k1.js ci4_k2.js ci4_k34.js ci4_k4v3.js ci4_ledger.js ci4_memo.js ci4_p2diag.js ci4_p3.js ci4_prof.js ci4_quick.js ci4_real.js ci4_ui.js ci4_ui2.js ci4_ui3.js ci4_ui4.js x_ils1.js x_ils2.js x_ils3.js x_ils4.js x_ils5.js x_ils6.js off_innsave.js tip_ui.js"
PH=$PH HD=$HD TESTS="lib.js same_hl.js state_hash.js s3_lib.js heavy.sh inputs_protect.js inputs_scan.js safe_rm.sh mode_restore.js $CI4T" bash tools/pack_off_hl.sh 101 $Z > $W/pack101_1.log 2>&1 || true
D=out/off/101
[ -f $D/dot-npb.html ] || { echo "pack failed"; tail -5 $W/pack101_1.log; exit 1; }
cp $HD/ai-physics.js $D/headless/
# これまでの書類（納品100のものをそのまま）
for d in 物理P0 物理P1 物理P2 物理P3 物理P4 物理P5 物理P6 物理P6.1 物理XBH 物理P7 修正50_51 修正版S1_S2_S3 試験の結果 CI4第1段 CI4第1段.1 CI4第1段.2 CI4第1段.3 CI4第2段.1 直し版RL1; do cp -r out/off/100/$d $D/; done
# CI4 第2段.2a
P=$D/CI4第2段.2a; mkdir -p $P/ソース $P/結果 $P/道具 $P/審査
cp "$REPO/CI4第2段.2a_報告.md" $P/CI4第2段.2a_報告.md
cp $W/CI4_S2_2_PLAN.md $P/CI4第2段.2a_計画.md
cp $W/mods_e2/tm_O53_99_zzci4a.js $P/ソース/
cp $R/diff_O57ze1_O57ze2.diff $P/ソース/HTMLの差_O57ze1_O57ze2.diff
diff -u $W/mods_e1/tm_O53_99_zzci4a.js $W/mods_e2/tm_O53_99_zzci4a.js > $P/ソース/モジュールの差_O57ze1_O57ze2.diff || true
cp work/ci4/build_O57ze2.log $P/結果/build_O57ze2.log
cp $W/fix22.py $W/u2g_pack.sh $W/ba22.py $W/pack101.sh harness/ci4_ui4.js $P/道具/
for f in "$REPO"/道具/*; do case "$(basename "$f")" in fix22b.py|patch_hl2.js|ci4_own.js|ci4e3_*|build_ze3.sh) ;; *) cp "$f" $P/道具/ ;; esac; done
# 審査（E-T10）：審査役の返事（そのまま）と渡した指示・表
cp "$REPO"/審査/* $P/審査/
# 結果（写真・大きいセーブ・写しは入れない）
copyres() { local src=$1 dst=$2; mkdir -p $dst; (cd $src && find . -type f \( -name '*.json' -o -name '*.log' -o -name '*.out' -o -name '*.md' -o -name '*.diff' -o -name '*.sh' -o -name '*.txt' -o -name '*.py' \) -size -3M ! -path '*_tmp/*' ! -name '*.save.json' ! -name '*state*.json' ! -name '*.in.json' -print0 | xargs -0 -I{} cp --parents {} $S/$dst/) || true; }
copyres $R $P/結果
cp out/rerun/NOTES.md $P/結果/試験の進め方の記録.md
if grep -q 'r108 end' out/r108/started.txt 2>/dev/null; then mkdir -p $P/結果/r108; (cd out/r108 && find . -type f \( -name '*.json' -o -name '*.log' -o -name '*.out' -o -name '*.md' -o -name '*.txt' -o -name '*.sh' \) -size -3M ! -name '*.save.json' ! -name '*state*.json' ! -name '*.in.json' -print0 | xargs -0 -I{} cp --parents {} $S/$P/結果/r108/) || true
else printf '%s\n' "この版の全体の回帰試験（r108、E-T11）は、この zip を作った時点（$(date +%H:%M)）でまだ終わっていませんでした（報告を見ること）。" > $P/結果/全体の回帰試験はまだ.txt; fi
grep -q CI4E2_P1_DONE $R/ci4e2_p1.out 2>/dev/null || printf '%s\n' "P-1（欄を開く時間）の機械が空いた時間の測りなおし（ci4e2_p1.sh。r108 のあと）は、この zip を作った時点（$(date +%H:%M)）でまだ終わっていませんでした（報告を見ること）。" > $P/結果/P-1の測りなおしはまだ.txt
cat > $D/はじめに読んでください.txt <<'EOF2'
納品101：CATCHER INTELLIGENCE 4.0 第2段.2a（球跡タブの十字の印の凡例と、同じ欄・分析タブの軽い直し）
- 遊ぶ版：dot-npb.html（O57ze2）。納品100（O57ze1）の CI4 のモジュールの画面の部分だけを直した版です（十字の凡例・※の注の折り返し・画面の言葉の途中で折らない・リードの型の見出し・分析タブの左の列の名前を折らない）。試合の処理・1035・乱数・セーブの形・ヘッドレスの答えは変えていません（試験で確かめました。報告を見ること）。
- ヘッドレス：headless/（headless152o）。
- 報告：CI4第2段.2a/CI4第2段.2a_報告.md（合格・不合格・未確認をすべて書きました。独立した審査 E-T10 は合格〔軽い指摘 8 件は報告 §3.5〕。全体の回帰試験 E-T11〔r108〕は合格：r107 と比べて合否が変わった項目 0。P-1 の機械が空いた時間の測りなおしも2回とも合格）。計画と合格の基準：CI4第2段.2a/CI4第2段.2a_計画.md（試験の前に書いたもの）。
- これまでの書類（CI4 第1段〜第2段.1、直し版 RL1 など）も入っています。
- 写真は納品101a 以降の zip に分けました（GitHub の1ファイル 100MB の上限のため）。
EOF2
(cd $D && sha256sum dot-npb.html headless/*.js headless/*.mjs > SHA256SUMS.txt)
NG=$(ls /home/user/fastapi/deliveries/dot-npb_101?_CI4第2段.2a_写真*.zip | wc -l)
printf '%s\n' "CI4 第2段.2a の写真は、納品101a〜（deliveries/dot-npb_101a_CI4第2段.2a_写真1.zip ほか、全部で $NG 個）にあります。中身の分け方は各 zip の「はじめに読んでください.txt」。" > $P/結果/写真はこちら.txt
rm -f out/off/$Z; (cd $D && zip -q -r -X "../$Z" .)
sz=$(stat -c %s out/off/$Z); [ $sz -lt 95000000 ] || echo "TOO_BIG $Z $sz"; ls -la out/off/$Z | awk '{print $5, $9}'
grep -o "\"output_sha256\": \"[a-f0-9]*\"" out/manifest.$PH.json
