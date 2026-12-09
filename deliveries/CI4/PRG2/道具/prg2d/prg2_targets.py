# CI4 PRG2 PRG-2：下書きの対象の表を作る（計画 §10 D22）。
#  python3 -I prg2_targets.py <engine.js> <fire.json（cond_fire.py の出力）> <出力の dir>
#  出力：targets_S.json（型 14 ごとの規則 15）、targets_O.json（状況の条件を持つ規則）、targets_R.json（よく出て文面が少なく PRG-1 の文面が無い規則）。
#  各規則：code・段・条件・goals・既存の文面・8 シーズンの発火の数・PRG-1 で足した文面の数・差し込み。書いた時刻はファイルの保存の時刻を見ること。
import sys, os, json, re
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..')); sys.path.insert(0, HERE)
import prg2_lib as L, prg2_gate2 as G
eng, firep, out = sys.argv[1:4]
R = L.load_final_rules(eng); F = json.load(open(firep, encoding='utf-8')); fire, new = F['fire'], F['new']
def info(r):
    m = 'R.' + r[0]
    return {'code': r[0], 'meaningId': m, 'phase': r[3], 'conds': r[4], 'goals': r[5], 'templates': [t for _, t in r[6]],
            'slotsInAllTemplates': sorted(set.intersection(*[set(L.slots_of(t)) for _, t in r[6]])) if r[6] else [],
            'fired8seasons': fire.get(m, 0), 'prg1NewTexts': new.get(m, 0), 'style': r[2]}
S = [{'k': k, 'name': G.STYLE_NAMES[k], 'atom': f'cStyle={k}', 'rules': sorted([info(r) for r in R if r[2] == k], key=lambda x: -x['fired8seasons'])} for k in range(14)]
O = sorted([info(r) for r in R if r[2] < 0 and set(r[4] or []) & G.O_CONDS], key=lambda x: -x['fired8seasons'])
oc = {x['code'] for x in O}
Rr = sorted([info(r) for r in R if r[2] < 0 and r[0] not in oc and fire.get('R.' + r[0], 0) >= 1500 and new.get('R.' + r[0], 0) == 0 and len(r[6]) <= 5], key=lambda x: -x['fired8seasons'])
os.makedirs(out, exist_ok=True)
for n, d in (('targets_S.json', S), ('targets_O.json', O), ('targets_R.json', Rr)):
    json.dump(d, open(os.path.join(out, n), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('S', sum(len(s['rules']) for s in S), 'fired', sum(1 for s in S for x in s['rules'] if x['fired8seasons']), '| O', len(O), 'fired', sum(1 for x in O if x['fired8seasons']), '| R', len(Rr))
for x in O[:40]: print('O', x['code'], x['phase'], x['conds'], x['fired8seasons'], x['prg1NewTexts'], x['templates'][0][:40])
for x in Rr: print('R', x['code'], x['phase'], x['conds'], x['fired8seasons'], len(x['templates']), x['templates'][0][:40])
