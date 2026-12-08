#!/bin/bash
# 本体B-2a を最優先で進める順番（ユーザーの指示 2026-12-08 11時半ごろ「B-2a の実装を最優先にしてよい。できたら納品して更新したゲームを」）。書いた時刻はファイルの保存の時刻を見ること。
#  1. 本体B-1-3 の静かな時間の測りと判定（b13_chain2.sh の B13CHAIN2_DONE）を待つ（測りのあいだは何も始めない。「重い試験 0 本」を守るため）。
#  2. B-1-3 の判定のまとめで FAIL・UNVERIFIED が 0 なら土台は合わせ版 O57zg7（headless166）、そうでなければ納品105 の O57zg6（headless165）。B-2a の計画 §6・合わせ版の計画 §0 のとおり。
#  3. ディスクの空きのため、比べを済ませた r115 の作業用の大きなファイルを縮める（gz_reg.py。消さない）。
#  4. zg7 なら合わせ版の列（m7_lane.sh の写し）を回し、判定 M7_SUMMARY が全部合格でなければ止める。
#  5. B-2a の列（b2a_chain.sh の写し：組み立て → ヘッドレス・ブラウザの列 → 静かな時間の T12 → 判定）。回帰試験の先回し（prio_reg2.sh）は、この列の終わりを待ってから始まる。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; O=$S/out
T7=/home/user/fastapi/deliveries/CI4/合わせ版_O57zg7/道具; D=/home/user/fastapi/deliveries/CI4/本体B/道具/b2a/下書き
trap 'echo "GO_B2A_DONE $(date +%T)"' EXIT
stop() { echo "GO_B2A_STOP $* $(date +%T)"; exit 1; }
t0=$(date +%s); until grep -aq 'B13CHAIN2_DONE' $O/ci4b13/b13_chain2.out 2>/dev/null; do [ $(( $(date +%s) - t0 )) -ge 50000 ] && stop "B-1-3 の判定が出ない"; sleep 20; done
echo "GO_B2A_B13_END $(date +%T)"
BASE=$(python3 -I - $O/ci4b13/b13_judge.txt <<'PY'
import json, sys
m = [l for l in open(sys.argv[1], encoding='utf-8', errors='replace') if l.startswith('まとめ ')]
if not m: print('none'); sys.exit()
o = json.loads(m[-1][len('まとめ '):])
print('zg7' if not o.get('FAIL') and not o.get('UNVERIFIED') else 'zg6')
PY
)
echo "GO_B2A_BASE $BASE（B-1-3 の判定のまとめ：$(grep -a '^まとめ' $O/ci4b13/b13_judge.txt | python3 -I -c "import json,sys; o=json.loads(sys.stdin.read()[4:]); print({k: len(v) for k, v in o.items()}, 'FAIL', o.get('FAIL'), 'UNVERIFIED', o.get('UNVERIFIED'))" 2>&1 | cut -c1-400)）"
[ "$BASE" = zg7 ] || [ "$BASE" = zg6 ] || stop "B-1-3 の判定のまとめが読めない"
python3 -I $S/work/gz_reg.py $O/r115 >> $O/r115/started.txt 2>&1; echo "GO_B2A_GZ115 rc=$? $(du -sh $O/r115 | cut -f1) free=$(df -h / | tail -1 | awk '{print $4}')"
if [ "$BASE" = zg7 ]; then
  mkdir -p $S/work/m7 $O/m7; cp $T7/m7_lane.sh $S/work/m7/m7_lane_run.sh || stop "m7_lane.sh の写しができない"
  echo "==> m7 $(date +%T)"; bash $S/work/m7/m7_lane_run.sh > $O/m7/m7_lane.out 2>&1; echo "EXIT m7 $? end=$(date +%T)"
  grep -aq '^M7_SUMMARY {"PASS": [0-9]*, "FAIL": 0, "UNVERIFIED": 0}' $O/m7/t/m7_judge.txt || stop "合わせ版 O57zg7 の判定が全部合格でない：$(grep -a M7_SUMMARY $O/m7/t/m7_judge.txt)"
  echo "GO_B2A_M7 $(grep -a M7_SUMMARY $O/m7/t/m7_judge.txt)"
fi
mkdir -p $S/work/ci4b2a $O/ci4b2a; cp $D/b2a_chain.sh $S/work/ci4b2a/b2a_chain_run.sh || stop "b2a_chain.sh の写しができない"
echo "==> b2a_chain $BASE $(date +%T)"; B2A_BASE=$BASE bash $S/work/ci4b2a/b2a_chain_run.sh > $O/ci4b2a/b2a_chain.out 2>&1; echo "EXIT b2a_chain $? end=$(date +%T)"
grep -a "B2A_JUDGE" $S/out/ci4b2a/t/b2a_judge.txt 2>/dev/null | tail -1
