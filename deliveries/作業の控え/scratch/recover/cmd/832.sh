kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
python3 - <<'EOF'
p='deliveries/試験基盤/試験の入力の保護と重い試験の制限.md'
s=open(p,encoding='utf-8').read()
old='### 4.2 いまの決まり（版2.1）'
new='### 4.2 いまの決まり（版2.2）'
s=s.replace(old,new)
s=s.replace('''- 版2.1（15:00）の直し：''','''- 版2.2（15:00）の直し（版2.1 を使いはじめてすぐ見つけた不具合2つ）：
  - ブラウザの数：`chrome-headless-shell` の「--headless」を含むプロセスを数えていたが、1つのブラウザに6つ（zygote・gpu・utility・renderer）あった。ブラウザ1つで 6（見積もり 15,600 MiB）と数え、ほかの重い試験がすべて待ちつづけた。→ 本体（`--type=` の無いもの）だけを数える。
  - 同じ種類の「道具を通したもの（印）」と「道具を通さないもの（名前）」を、大きいほうだけとっていた。hl を道具で1つ、道具の外（S1 の s1_b4）で1つ動かすと 1 と数えた。→ 名前で数えるときは、先祖に heavy.sh があるもの（印で数え済み）を除き、印の数に足す。
  - このため、r101z（回帰試験）と S3 の laneB を、試験が1つも始まらないうちに止めて、版2.2 で始めなおした。
- 版2.1（15:00）の直し：''')
s=s.replace('''  - 種類ごとに、印の数とプロセスの数の大きいほうをとる（二重に数えない）。''','''  - 種類ごとに、印の数＋道具の外のプロセスの数（先祖に heavy.sh があるプロセスは印で数え済みなので数えない）。''')
s=s.replace('''`chrome-headless-shell` の本体の数＝browser。''','''`chrome-headless-shell` の本体（`--type=` の無いもの）の数＝browser。''')
open(p,'w',encoding='utf-8').write(s)
EOF
cp /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness/heavy.sh deliveries/試験基盤/道具/heavy.sh; grep -n '版2' deliveries/試験基盤/試験の入力の保護と重い試験の制限.md | head