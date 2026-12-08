#!/bin/bash
# CI4 第2段.1 D-T8：速さ。O57zd4（headless152m）と O57ze1（headless152n）で、自分の球団の試合を 6 日進める時間を、ほかの重い試験を止めた時間に交互に 5 回ずつ測る。
#   基準（work/ci4e/CI4_S2_PLAN.md の D-T8、試験の前に決めた）：中央値の比（152n ÷ 152m）が 1.05 以下。
#   ほかの重い試験（heavy.sh で動くもの、r106 をふくむ）がすべて終わるまで待ってから始める。測るあいだに重い試験が始まったら、その回の結果に印を付ける（捨てない）。
#   書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4e/t8; mkdir -p $H
busy() { pgrep -f "bash .*heavy.sh" > /dev/null; }
echo "==> wait_idle $(date +%T)"; for i in $(seq 1 1440); do busy || break; sleep 60; done; busy && { echo "WAIT 24時間たっても重い試験が終わらない"; exit 1; }
echo "==> t8 $(date +%T)"
for k in 1 2 3 4 5; do for v in 152m 152n; do
  b0=$(busy && echo 1 || echo 0); timeout 1800 node --expose-gc ci4_t8.js ../headless$v $H/t8_${v}_$k.json --games 6 --seed 31 > $H/t8_${v}_$k.log 2>&1; rc=$?; b1=$(busy && echo 1 || echo 0)
  echo "EXIT t8_${v}_$k $rc busy_before $b0 busy_after $b1"; done; done
python3 -I - $H > $H/t8_cmp.txt 2>&1 <<'PY'
import json, sys, glob, statistics, os
H = sys.argv[1]; r = {}
for v in ('152m', '152n'):
    r[v] = [json.load(open(f'{H}/t8_{v}_{k}.json'))['ms'] for k in range(1, 6) if os.path.exists(f'{H}/t8_{v}_{k}.json')]
    print(v, '6日の時間（ms）', [round(x) for x in r[v]], '中央値', round(statistics.median(r[v])) if r[v] else None)
ok = len(r['152m']) == 5 and len(r['152n']) == 5
ratio = statistics.median(r['152n']) / statistics.median(r['152m']) if ok else None
print('中央値の比 152n÷152m', round(ratio, 4) if ratio else None)
print('D-T8', 'PASS' if ok and ratio <= 1.05 else 'FAIL')
PY
echo "EXIT t8_cmp $?"; tail -2 $H/t8_cmp.txt; echo "CI4E_T8_DONE $(date +%T)"
