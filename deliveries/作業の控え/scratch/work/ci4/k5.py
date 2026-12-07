# K-5 の測りなおし（CI4 なし → CI4 ありの HTML の差が、モジュールの追加だけか）。python3 -I k5.py <なしの名前> <ありの名前> <モジュール> <出力 json>
import json, hashlib, subprocess, sys, datetime
S = '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad'
a, b, mod, out = sys.argv[1:5]
A, B = f'{S}/out/dot-npb.{a}.html', f'{S}/out/dot-npb.{b}.html'
h = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest()[:16]
dfile = f'{S}/work/ci4/k5_{a}_{b}.diff'
with open(dfile, 'w', encoding='utf-8') as fo: subprocess.run(['nice', '-n', '10', 'diff', A, B], stdout=fo)
D = open(dfile, encoding='utf-8').read().split('\n')
add = [l[2:] if l.startswith('> ') else '' for l in D if l.startswith('>')]
rem = [l for l in D if l.startswith('<')]
hunks = [l for l in D if l[:1].isdigit()]
m = open(mod, encoding='utf-8').read().rstrip('\n').split('\n')
pos = next((i for i in range(len(add) - len(m) + 1) if add[i:i + len(m)] == m), None)
other = [x for i, x in enumerate(add) if pos is None or not (pos <= i < pos + len(m))]
soccer = sum(1 for x in add if 'soccer' in x.lower() or 'サッカー' in x)
log = open(f'{S}/work/ci4/build_{b}.log', encoding='utf-8').read()
built = 'patches=' in log and 'refused' not in log and 'WARNING' not in log
ok_b = not rem and pos is not None and len(other) == 3 and other[0].startswith('/* ====') and other[1] == '' and other[2] == ''
now = datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M')
R = {'id': 'K-5', 'at': now, 'before': {'html': f'dot-npb.{a}.html', 'sha16': h(A)}, 'after': {'html': f'dot-npb.{b}.html', 'sha16': h(B)}, 'checks': [
  {'id': 'K-5a', 'd': f'ビルドのガード（1035 FINAL の区間・head・tail がバイト単位で同じでないと build.py が止まる）が働いたまま、{b} のビルドが出力まで終わった（拒否・警告なし）', 'st': 'PASS' if built else 'FAIL', 'v': {'log': f'work/ci4/build_{b}.log'}},
  {'id': 'K-5b', 'd': f'{a}（CI4 なし）→ {b} の HTML の差は行の追加だけ（消した行・書きかえた行が0）。足した行は CI4 のモジュール（そのまま続けて）と、ビルドが付ける見出し1行・空行2行だけ', 'st': 'PASS' if ok_b else 'FAIL',
   'v': {'added': len(add), 'removed': len(rem), 'hunks': hunks, 'moduleLines': len(m), 'moduleLinesContiguous': pos is not None, 'otherLines': other[:5], 'diff': f'work/ci4/k5_{a}_{b}.diff'}},
  {'id': 'K-5c', 'd': '足した行にサッカーの語（soccer・サッカー）が1つも無い', 'st': 'PASS' if soccer == 0 else 'FAIL', 'v': {'soccerHits': soccer}},
  {'id': 'K-5d', 'd': 'セーブのキーが CI4 なしと同じ：静的な確かめでは決めない。K-1 の結果で判定する', 'st': 'INFO', 'v': {'see': 'k1.json'}}]}
json.dump(R, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps({c['id']: c['st'] for c in R['checks']}), len(add), len(rem), hunks, len(m))
