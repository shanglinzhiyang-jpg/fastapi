kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
python3 - <<'EOF'
p='deliveries/試験基盤/試験の入力の保護と重い試験の制限.md'
s=open(p,encoding='utf-8').read()
a=s.index('## 4. 重い試験の同時実行の制限')
b=s.index('## 5. まだできていないこと')
new='''## 4. 重い試験の同時実行の制限（`heavy.sh`）
### 4.1 起きたこと（メモリ不足 2 回）
| 回 | 時刻 | 起きたこと | 原因 |
|---|---|---|---|
| 1 | 12:42 | zh（`s1_zh.js`）2 つ＋Chromium で、zh の 1 つが殺された | 重い試験の数の決まりが無かった → 版1（R1〜R3）を作った |
| 2 | 14:15 | zh 8.3 GB＋ブラウザ＋ヘッドレスの試験 `s3_fault_hl.js`（約 3.7 GB）で、zh がまた殺された | 版1は「ブラウザ」と「zh」しか数えず、中くらいのヘッドレスの試験を道具を通さずに始めた。あわせて `pgrep -c` が 0 件のとき「0」を 2 回出して比べに失敗する不具合があった |

- 2 回とも、殺されたのは S1 の zh の試験です。S1 の zh_a2 は `heavy.sh zh` でやりなおします（まだ終わっていません）。

### 4.2 いまの決まり（版2.1）
使い方：`bash heavy.sh <browser|zh|meas|hl|stat> <command...>`

| 決まり | 中身 |
|---|---|
| M1 | 種類ごとの見積もり（ピーク）：browser 2600・zh 8600・meas 7200・hl 4000・stat 1200（MiB） |
| M2 | 動いている重い試験の見積もりの合計＋始めるものの見積もり ≦ 13500 MiB のときだけ始める |
| M3 | ブラウザ（Chromium）は同時に 2 つまで |
| M4 | 始める前に、空きメモリ（MemAvailable）が、始めるものの見積もり以上あること |

- 数えるもの：
  - `heavy.sh` で始めたもの（印のファイル `locks/run/<種類>.<pid>`。終わったら消す。プロセスが死んで残った印は数えない）。
  - `heavy.sh` を通さずに動いているもの（プロセスの名前で数える）：`s1_zh.js`・`bp7_years.js`＝zh、`s1_meas.js`＝meas、`s1_stat.js`＝stat、`s3_fault_hl.js`・`s1_b4.js`＝hl、`chrome-headless-shell` の本体の数＝browser。
  - 種類ごとに、印の数とプロセスの数の大きいほうをとる（二重に数えない）。
- 版2.1（15:00）の直し：`bp7_years`（年代の試験）を hl でなく zh の大きさで数える（`tz` で動かすと hl と二重に数えていた）。S1 の `s1_b4` を hl で数える。
- 見積もりは、そのときの `ps` の RSS の最大から、少し余裕をとって決めました。測っていない試験の大きさは推定です。

### 4.3 回帰試験の台本での使い方
- ブラウザの試験は `tb`（`heavy.sh browser`）、zh は `tz`（`heavy.sh zh`）で走らせます（r99・r100・r101 から）。
- ヘッドレスの試験（`s3_fault_hl.js`・`s3_review_hl.js`・`mode_restore` のヘッドレスなど）は `heavy.sh hl` で走らせます（r101z・r101z3 から）。
- 1 つの試験の中でブラウザを 2 つ起こすもの（`mode_restore.js` の M-5 など）は、自分のブラウザを閉じてから次のブラウザを起こします。
- 時間を計る試験（S1 の t_P*）は、ほかの重い試験と同時に走らせません。
  - **守れなかったこと**：14:44〜14:46 の S1 の t_P0_1 の時間の測りと、私の O57z のビルドと試し（g_probe.js）が重なりました。t_P0_1 の時間は汚れている可能性があります。t_P0_2 を、あとで重ならないときにもう一度測っています。

'''
s=s[:a]+new+s[b:]
open(p,'w',encoding='utf-8').write(s)
EOF
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
cp $S/harness/heavy.sh deliveries/試験基盤/道具/heavy.sh; git status --short | head