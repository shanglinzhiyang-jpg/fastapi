#!/bin/bash
# CI4 第1段.3 C-T6 の撮りなおし（縦 390）。列 b の場面 D（縦 390）は、別の場面（関本・フォーク・首振り0回）になった（場面 D は時間で変わる。第1段.2 §2.5 と同じ）。
#   C-T6 の対象の場面（赤星・最初のサインが投手のチェンジアップ・低め・首振り1回）が撮れるまで、同じ道具・同じ手順で縦 390 だけを3回まで撮りなおす。撮れた回・撮れなかった回をすべて残す。
#   基準（C-T6）は変えない。書いた時刻はファイルの保存の時刻を見ること。重い試験は heavy.sh の先着順。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/ci4d/d; mkdir -p $H; W=$S/work/ci4d
SD=$S/out/ci4/k/c2d_state.json; Z=$S/out/dot-npb.O57zd4.html
node inputs_protect.js check > $H/inputs_d.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
for k in 1 2 3; do mkdir -p $H/try$k; echo "==> c2shotD390_try$k $(date +%T)"
  C2_SCENES=D C2_RELIEF=シコースキー,前田 C2_RINN=3 bash heavy.sh browser timeout 3600 node $W/ci4_c2shotR_txt.js $Z $SD $H/try$k O57zd4 with "" 390x844 2 400 > $H/try$k.log 2>&1; echo "EXIT c2shotD390_try$k $?"
  python3 -I - $H/try$k/O57zd4.json > $H/try$k.txt 2>&1 <<'PY'
import json, sys
d = json.load(open(sys.argv[1], encoding='utf-8')); r = d['runs'][0]; D = r['scenes'].get('D')
if not D: print('場面 D なし'); sys.exit(1)
p = D['probe']; L = p.get('lead', {}); g = lambda k: (L.get(k) or {}).get('text')
print('step', D['step'], p.get('pitcher'), 'vs', p.get('batter'), 'pi', p.get('pi'), '最初', g('initial'), '出し手', L.get('source'), '首振り', L.get('rejects'), '投手の案', g('pitcherTop'), '合意', g('agreed'))
hit = L.get('source') == 'P' and (L.get('rejects') or 0) >= 1
print('対象の場面（最初のサインが投手・首振りあり）', 'HIT' if hit else 'MISS'); sys.exit(0 if hit else 2)
PY
  rc=$?; cat $H/try$k.txt; [ $rc -eq 0 ] && break; done
echo "CI4D_D_DONE $(date +%T)"
