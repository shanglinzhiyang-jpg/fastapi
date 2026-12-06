kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/recover/fakerepo; D="deliveries/試験基盤/試験の入力の保護と重い試験の制限.md"; python3 - "$D" <<'EOF'
import sys
p = sys.argv[1]; s = open(p, encoding='utf8').read()
old_h = '### 4.1 起きたこと（メモリ不足 3 回）'
assert s.count(old_h) == 1
s = s.replace(old_h, '### 4.1 起きたこと（メモリ不足 4 回）')
anchor = '- 1・2 回目に殺されたのは S1 の zh の試験です。'
assert s.count(anchor) == 1
row4 = '| 4 | 17:17 | 同じ `mode_restore.js`（S2 の直す前の版の回のやりなおし、bigbrowser）で、Chrome が 8.6 GB まで増えて殺された | **試験の道具の誤り**（2026-12-06 17:20 に分かった）：ページの中で `await window.__solo.start(...)` をしていた。ホストの start は、プロ野球の画面が閉じるまで終わらない約束（`openNPB` の `new Promise(res => new NpbScene(g, res, q))`）を待つので、評価が永久に終わらず、その間に Chrome のメモリが増えた。3 回目も同じ原因（6.8 GB）。`s3_shots.js` も同じ書き方だった（16:13 に EXIT 124 で切れた回の原因と考えられる）。→ 待たずに呼び、画面が積まれるまで最大 30 秒待つ（mode_restore 版2・s3_shots 版2）。画面を開いたままメモリが増えた理由は調べていない |\n\n'
# 表の最後の行（3 回目）のあとに足す
i = s.index(anchor)
j = s.rfind('\n\n', 0, i)
s = s[:j] + '\n' + row4.rstrip('\n') + s[j:]
s = s.replace(anchor, '- 3・4 回目は、見積もり（版2.3 の bigbrowser）より先に、試験の道具の誤り（4 回目の行）が原因でした。版2 の道具で S2 の前と後の版をやりなおします（r101f の laneMR）。\n' + anchor)
open(p, 'w', encoding='utf8').write(s)
EOF
sed -n 49,60p "$D" | cut -c1-200