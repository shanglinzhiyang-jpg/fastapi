#!/bin/bash
# 第3段.3 の S33-T4 の観察の続き（判定に使わない。結果を見たあとで書いた）：列の中の2年分のセーブの時間が、2回とも O57zg2 のほうが遅かった
# （1153 と 641ms、1106 と 777ms。どちらも O57zg2 を先に回した）。静かな時間（O57zg1 を先）では 413 と 414ms。
# 回す順番のせいかを分けるため、同じ道具 s33_ui_fix.js・同じ2年分のセーブで、O57zg1 → O57zg2 → O57zg2 → O57zg1 の順に回す。画面の回しなおしの列が終わってから始める。
# 出力は out/s33/b3_order。書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
D3=/home/user/fastapi/deliveries/CI4/第3段/道具; IN=$S/work/s32/in; O=$S/out; H=$O/s33/b3_order; mkdir -p $H
w=0; until grep -q '^UIFIX_DONE' $O/s33/uifix.out 2>/dev/null; do sleep 60; w=$((w+1)); [ $w -gt 300 ] && { echo "ORDER_WAIT_TIMEOUT $(date +%T)"; exit 1; }; done
i=0; for B in O57zg1 O57zg2 O57zg2 O57zg1; do i=$((i+1)); t=ord${i}_$B
  echo "==> $t $(date +%T) load=$(cut -d' ' -f1 /proc/loadavg) others=[$(pgrep -fc 'node .*(ci4|s3|b12|own|perf|regr|heavy)' )]"
  (cd $S/harness && bash heavy.sh browser node $D3/s33_ui_fix.js $O/dot-npb.$B.html $IN/s32_2y.json $H/$t.json > $H/$t.log 2>&1); echo "EXIT $t $? end=$(date +%T) load=$(cut -d' ' -f1 /proc/loadavg)"
  python3 -I -c "import json,sys;j=json.load(open('$H/$t.json'));print('SAVE', '$t', j['save']['ms'])" 2>&1
done
echo ORDER_OBS_DONE $(date +%T)
