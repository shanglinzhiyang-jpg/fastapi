kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/recover/fakerepo; F="deliveries/試験基盤/試験の入力の保護と重い試験の制限.md"; S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; python3 - "$F" <<'EOF'
import sys
f=sys.argv[1]; s=open(f,encoding='utf-8').read()
s=s.replace("### 4.1 起きたこと（メモリ不足 2 回）","### 4.1 起きたこと（メモリ不足 3 回）",1)
s=s.replace("""| 2 | 14:15 | zh 8.3 GB＋ブラウザ＋ヘッドレスの試験 `s3_fault_hl.js`（約 3.7 GB）で、zh がまた殺された | 版1は「ブラウザ」と「zh」しか数えず、中くらいのヘッドレスの試験を道具を通さずに始めた。あわせて `pgrep -c` が 0 件のとき「0」を 2 回出して比べに失敗する不具合があった |
""","""| 2 | 14:15 | zh 8.3 GB＋ブラウザ＋ヘッドレスの試験 `s3_fault_hl.js`（約 3.7 GB）で、zh がまた殺された | 版1は「ブラウザ」と「zh」しか数えず、中くらいのヘッドレスの試験を道具を通さずに始めた。あわせて `pgrep -c` が 0 件のとき「0」を 2 回出して比べに失敗する不具合があった |
| 3 | 15:35 | モードの復元の試験 `mode_restore.js`（S2 の直す前の版で測る回）のページ（renderer）が 6.8 GB まで増え、cgroup のメモリ不足で殺された（Target crashed） | この試験はページのヒープを 6 GB まで許す設定で動く。ブラウザの見積もり 2600 MiB は小さすぎた。ヘッドレスの部分（M-1 の 3 回）は合格していて、ブラウザの部分だけをやりなおす |
""",1)
s=s.replace("- 2 回とも、殺されたのは S1 の zh の試験です。S1 の zh_a2 は `heavy.sh zh` でやりなおします（まだ終わっていません）。",
"- 1・2 回目に殺されたのは S1 の zh の試験です。S1 の zh_a2 は `heavy.sh zh` でやりなおします（まだ終わっていません）。\n- 3 回目に殺されたのは S2 の評価（モードの復元の試験の、直す前の版の回）です。版2.3 でやりなおします。",1)
s=s.replace("### 4.2 いまの決まり（版2.2）\n使い方：`bash heavy.sh <browser|zh|meas|hl|stat> <command...>`","### 4.2 いまの決まり（版2.3）\n使い方：`bash heavy.sh <browser|bigbrowser|zh|meas|hl|stat> <command...>`",1)
s=s.replace("| M1 | 種類ごとの見積もり（ピーク）：browser 2600・zh 8600・meas 7200・hl 4000・stat 1200（MiB） |","| M1 | 種類ごとの見積もり（ピーク）：browser 2600・bigbrowser 7000・zh 8600・meas 7200・hl 4000・stat 1200（MiB）。browser で呼んでも、コマンドが `mode_restore.js` を含むものは bigbrowser として数える |",1)
s=s.replace("| M3 | ブラウザ（Chromium）は同時に 2 つまで |","| M3 | ブラウザ（Chromium）は同時に 2 つまで（browser と bigbrowser を合わせて） |",1)
s=s.replace("- 版2.2（15:00）の直し（版2.1 を使いはじめてすぐ見つけた不具合2つ）：","- 版2.3（15:40）の直し（3回目のメモリ不足のあと）：種類 bigbrowser（見積もり 7000 MiB）を足した。動いている `heavy.sh` を壊さないよう、ファイルは新しく作って `mv` で置きかえた（ファイルの中身を書きかえると、読みかけの bash がおかしくなる）。\n- 版2.2（15:00）の直し（版2.1 を使いはじめてすぐ見つけた不具合2つ）：",1)
open(f,'w',encoding='utf-8').write(s)
EOF
cp $S/harness/heavy.sh deliveries/試験基盤/道具/heavy.sh; git diff --stat