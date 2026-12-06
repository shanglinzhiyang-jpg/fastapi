# 2689web のページ（rt/cache2689）から、年・球団ごとの実際のチームの盗塁・盗塁死・本塁打・試合数を数える
# 使い方：RT_PY=<rt/py のフォルダ> python3 sbr_real_teams.py <年,年,...> <out.json>   （2689web.com のページのキャッシュ rt/cache2689 を読む。出力は sbr_real_teams.json）
import sys, os, json
sys.path.insert(0, os.environ.get("RT_PY", "rt/py"))
from league import league, CE, PA_
ys = [int(x) for x in sys.argv[1].split(',')]; out = {}
for y in ys:
    for lg in ['C', 'P']:
        try: L = league(y, lg)
        except Exception as e: print('skip', y, lg, e); continue
        for t, d in L.items():
            b = d['bat']; rec = d.get('rec') or [0, 0, 0]
            g = sum(int(str(x)) for x in rec[:3]) if rec else 0
            out[f'{t}{y}'] = dict(y=y, lg=lg, G=g, SB=sum(x['盗塁'] for x in b), CS=sum(x['盗刺'] for x in b), HR=sum(x['本塁'] for x in b), PA=sum(x['打席'] for x in b))
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0); print(len(out))
