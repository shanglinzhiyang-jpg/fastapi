#!/bin/bash
# 2026-12-07 07:25 O57zc9・headless152i（O57z4＋CI4）。CI4 第1段の直し版（第1段.1）：U-2 の見なおし2回目（O57zc8 の写真）の指摘①②⑧だけを直した。
#   ② 球跡タブ：打席のあいだ、「前の打席」の見出しの下に出ていた「いまの投手・捕手・球数・カウント」の行を、見出しの前に「いま　」を付けて出す。
#   ① 球跡タブ：図の下の「点＝前の打者への球／色・内外＝いまの打者から」を、いちばん弱い灰色から注意の色にする。
#   ⑧ 分析タブ：利用者に意味の分からない言葉（ヘッドレスの命令の名前・「記録」の後の番号・「調整」）を言いかえる。値は同じ。
#   変えたのは部品 trk（球跡タブ）と aud（分析タブ）だけ。集計・検査・メモ（core・memo）は O57zc8 とバイト単位で同じ（K-5 の差で確かめる）。
# この列（ヘッドレス）：ゲームの動き・セーブが CI4 あり・なしで同じこと（K-1 の3つのモード）、ヘッドレスの全体の一致（same_hl、K-6 の一部）、
#   台の試験（C1〜C6、ci4_fix）と、quick（ブラウザの列の real が使う）。道具・引数は O57zc8 の ci4_c8a.sh と同じ。CI4 なしの側は g/ の結果（headless147）。
#   K-3・K-4・P-1（メモ）・P-3 は core・memo を試す試験なので、O57zc8（out/ci4/k）の結果をそのまま使う（その理由は K-5 の差で core・memo が同じこと）。基準は計画のまま。優先なし（先着順）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; G=$S/out/ci4/g; H=$S/out/ci4/m; SV=../work/ci4/in/real_2004_G_O57wa.json
mkdir -p $H
node inputs_protect.js check > $H/inputs_a.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local cls=$1 n=$2 to=$3; shift 3; echo "==> $n $(date +%T)"; bash heavy.sh $cls timeout $to "$@" > $H/$n.log 2>&1; local rc=$?; echo "EXIT $n $rc"; grep -aE '^SUMMARY|SAME-ALL' $H/$n.log | tail -1; }
run hl quick 3600 node ci4_quick.js ../headless152i $SV $H/quick.json
run hl fix 3600 node ci4_fix.js ../headless152i $SV $H/fix.json
L=""; for M in legacy shadow physics-v1; do run hl k1_${M}_headless152i 5400 node ci4_k1.js one ../headless152i $M $H/k1_${M}_headless152i.json; L="$L $H/k1_${M}_headless152i.json $G/k1_${M}_headless147.json"; done
node ci4_k1.js cmp $H/k1.json $L > $H/k1_cmp.log 2>&1; echo "EXIT k1cmp $?"; grep SUMMARY $H/k1_cmp.log
run hl k6_same_hl 5400 node /home/user/fastapi/.claude/skills/dot-npb-design/scripts/same_hl.js ../headless152i ../headless147
echo "CI4_C9A_DONE $(date +%T)"
