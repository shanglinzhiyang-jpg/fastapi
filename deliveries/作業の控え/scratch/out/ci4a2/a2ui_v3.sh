#!/bin/bash
# CI4 本体A-2：A2-T10・A2-T8(f) のブラウザの試験のやりなおし（道具 ci4_a2ui.js 版3）。版1 は legacy にもどしたあとの「次の日へ」で
# 「試合前の確認」（sc.pick）を待ったまま止まった（列 b の a2ui はこの台本の前に止めた。計画 §6）。ui_cmp も版2 の結果で回しなおす（ui_cmp3.txt）。
# 版3（a2ui_v3.sh）：版2 も、監督の試合の日の「試合前の作戦ボード」と降板ラインの選択の間を回り続けて止まった（結果/b/dbg/dbg.log）。日付が進むこと・1日の取り消しは G.soloNextDay で確かめる。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4a2/b; U=$S/out/ci4h1/b
Z=$S/out/dot-npb.O57zf2.html; ST=$S/out/r76/pq_state.json
echo "==> a2ui_v3 $(date +%T)"; bash heavy.sh browser timeout 2400 node ../work/ci4a2/ci4_a2ui.js $Z $ST $H/ui4 $H/a2ui_v3.json 390,320 > $H/a2ui_v3.log 2>&1; echo "EXIT a2ui_v3 $?"
grep -av '^heavy.sh' $H/a2ui_v3.log | grep -aE '^SUMMARY|^(PASS|FAIL|UNVERIFIED) A2|ERR' | cut -c1-300
python3 -I - $U/ui_O57zf1.json $H/ui_O57zf2.json $H/a2ui_v3.json > $H/ui_cmp3.txt 2>&1 <<'P'
import json,sys
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]));c=json.load(open(sys.argv[3]))
A={(s['mode'],s['w']):s for s in a['shots']};B={(s['mode'],s['w']):s for s in b['shots']}
for k in sorted(set(A)|set(B)):
    x=A.get(k);y=B.get(k)
    if not x or not y: print('A5',k,'写真なし'); continue
    ok=x['title']==y['title'] and x['items']==y['items'] and x['note']==y['note']
    print('A5 O57zf1→O57zf2',k,'題名・項目・右の値・説明の文','same' if ok else 'DIFF','PASS' if ok else 'FAIL')
for w in (390,320):
    d=c.get('data',{}).get('t10_%d'%w)
    x=A.get(('legacy',w))
    if not d or not x: print('A2-T10 プレーの設定',w,'記録なし FAIL'); continue
    o=d['opt']; ok=o.get('title')==x['title'] and o.get('items')==x['items'] and o.get('note')==x['note']
    print('A2-T10 legacy にもどしたあとの「プレーの設定」',w,'O57zf1 の legacy と 題名・項目・右の値・説明の文','same' if ok else 'DIFF','PASS' if ok else 'FAIL')
P
echo "EXIT ui_cmp3 $?"; cat $H/ui_cmp3.txt
echo "CI4A2_UIV3_DONE $(date +%T)"
