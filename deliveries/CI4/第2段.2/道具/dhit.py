# 場面 D の写真が対象の場面（最初のサインが投手・首振りあり）かを調べる（第1段.3 ci4d_d.sh と同じ見方）。使い方：python3 -I dhit.py <O57ze2.json> <幅x高さ>
import json, sys
d = json.load(open(sys.argv[1], encoding='utf-8')); vp = sys.argv[2]
r = next((x for x in d['runs'] if x.get('vp') == vp), None); D = r and r['scenes'].get('D')
if not D: print(vp, '場面 D なし'); sys.exit(1)
p = D['probe']; L = p.get('lead', {}); g = lambda k: (L.get(k) or {}).get('text')
print(vp, 'step', D['step'], p.get('pitcher'), 'vs', p.get('batter'), 'pi', p.get('pi'), '最初', g('initial'), '出し手', L.get('source'), '首振り', L.get('rejects'), '投手の案', g('pitcherTop'), '合意', g('agreed'))
hit = L.get('source') == 'P' and (L.get('rejects') or 0) >= 1
print(vp, '対象の場面（最初のサインが投手・首振りあり）', 'HIT' if hit else 'MISS'); sys.exit(0 if hit else 2)
