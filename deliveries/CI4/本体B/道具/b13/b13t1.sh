#!/bin/bash
# CI4 本体B-1-3 の B13-T1（組み立て）の判定の出力（計画 CI4_BODY_B13_PLAN.md §3 D4・§5 B13-T1）。書いた時刻はファイルの保存の時刻を見ること。
# bash b13t1.sh <出力のファイル>
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; B=/home/user/fastapi/deliveries/CI4/本体B; OUT=$1; O=out/ci4b13/build_O57zg5
{
echo "## 乱数の関数の数（b1t1_rng.py mods_O57zg3 → mods_O57zg5）"; python3 -I $B/道具/b1t1_rng.py work/ci4b12/mods_O57zg3 work/ci4b13/mods_O57zg5 2>&1 | tail -4
echo "## モジュールの差"; diff -rq work/ci4b12/mods_O57zg3 work/ci4b13/mods_O57zg5
echo "## 1035 の区間の sha256（manifest の final1035_sha256）"; for n in O57zg3 O57zg5; do echo "$n $(grep -o '"final1035_sha256": *"[0-9a-f]*"' root90/var/$n/out/manifest.O53.json)"; done
a=$(grep -o '"final1035_sha256": *"[0-9a-f]*"' root90/var/O57zg3/out/manifest.O53.json); b=$(grep -o '"final1035_sha256": *"[0-9a-f]*"' root90/var/O57zg5/out/manifest.O53.json); [ -n "$a" ] && [ "$a" = "$b" ] && echo "T1_1035 SAME" || echo "T1_1035 DIFF"
echo "## HTML の差（O57zg3 → O57zg5）と zzci4b の区間"
z=$(grep -n "tm_O53_99_zzci4b.js ====" out/dot-npb.O57zg5.html | cut -d: -f1); v=$(grep -n "tm_O53_99_zzci4v.js ====" out/dot-npb.O57zg5.html | cut -d: -f1); echo "区間 $z〜$((v-1))"
grep -E '^[0-9]' $O/diff_O57zg3_O57zg5.diff | tr '\n' ' '; echo
bad=0; for h in $(grep -E '^[0-9]' $O/diff_O57zg3_O57zg5.diff | sed -E 's/^[0-9,]+[acd]//'); do lo=${h%,*}; hi=${h#*,}; [ $lo -ge $z ] && [ $hi -lt $v ] || bad=$((bad+1)); done; echo "T1_HTML_OUTSIDE $bad"
echo "## engine.js の差（headless163 → headless164。もとは O57zg2 なので B-1-2 の差もふくむ）と（headless160 → headless164。B-1-3 だけの差）"
z=$(grep -n "tm_O53_99_zzci4b.js ====" headless164/engine.js | cut -d: -f1); v=$(grep -n "tm_O53_99_zzci4v.js ====" headless164/engine.js | cut -d: -f1); L=$(wc -l < headless164/engine.js); echo "区間 $z〜$((v-1))・全体 $L 行"
grep -E '^[0-9]' $O/engine_diff_163_O57zg5.diff | tr '\n' ' '; echo
bad=0; for h in $(grep -E '^[0-9]' $O/engine_diff_163_O57zg5.diff | sed -E 's/^[0-9,]+[acd]//'); do lo=${h%,*}; hi=${h#*,}; if [ $lo -eq 1 ] && [ $hi -eq 1 ]; then continue; fi; if [ $lo -ge $z ] && [ $hi -lt $v ]; then continue; fi; sed -n "${lo}p" headless164/engine.js | grep -q '^return { NPB_factory, meta:' && continue; bad=$((bad+1)); done; echo "T1_ENGINE_OUTSIDE $bad"
diff headless160/engine.js headless164/engine.js | grep -E '^[0-9]' | tr '\n' ' '; echo
echo "## README の差（headless163 → headless164）と「CI4 本体 第A段」の節"
h=$(grep -n "^## CI4 本体 第A段" headless164/README.md | cut -d: -f1); n=$(awk -v h=$h 'NR>h && /^## /{print NR; exit}' headless164/README.md); [ -n "$n" ] || n=$(( $(wc -l < headless164/README.md) + 1 )); echo "節 $h〜$((n-1))"
grep -E '^[0-9]' $O/readme_diff_163_O57zg5.diff | tr '\n' ' '; echo
bad=0; for x in $(grep -E '^[0-9]' $O/readme_diff_163_O57zg5.diff | sed -E 's/^[0-9,]+[acd]//'); do lo=${x%,*}; hi=${x#*,}; [ $lo -gt $h ] && [ $hi -lt $n ] || bad=$((bad+1)); done; echo "T1_README_OUTSIDE $bad"
echo "## headless163 と engine.js・README.md 以外のファイル"; k=0; for f in $(cd headless163 && find . -type f ! -name engine.js ! -name README.md ! -name .ok | sort); do cmp -s headless163/$f headless164/$f || { echo "DIFF_FILE $f"; k=$((k+1)); }; done; echo "T1_OTHER_FILES $k"
echo "## refused・WARNING"; echo "T1_REFUSED $(grep -c 'refused\|WARNING' work/ci4/build_O57zg5.log)"
echo "## HTML の sha256"; sha256sum out/dot-npb.O57zg5.html | cut -c1-64
} > $OUT 2>&1
grep -E "^T1_|PASS|FAIL" $OUT
