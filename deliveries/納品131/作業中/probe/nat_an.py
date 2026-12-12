# 納品131 開発データだけの調べ：nat/lose の記録から (1) 条件どうしの相関 (2) 先読みで候補による次の試合の差（候補間の分散）
import json, sys, math, glob, itertools, statistics as st
out = {'corr': {}, 'la': {}}
files = sorted(glob.glob(sys.argv[1] + '/nat_*_*.json'))
def num(v):
    if isinstance(v, dict): return v.get('n', 0)
    return v if v is not None else 0
for fn in files:
    d = json.load(open(fn)); key = d['save'] + '_' + d['mode']; ids = d['condIds']
    recs = d['recs']; F = [[num(x) for x in r['f']] for r in recs]; G = [r['g'] for r in recs]
    # (1) 二値の出来事：負け・完封負け・1番打者無安打・1番打者本塁打なし・2番打者無安打・抑えセーブ・先発の自責 3 以上
    ev = {
      'L': lambda f: f[1] >= 1, 'SOL': lambda f: f[5] >= 1, 'b1H0': lambda f: f[8] == 0, 'b1HR0': lambda f: f[9] == 0, 'b2H0': lambda f: f[13] == 0,
      'clSV': lambda f: f[23] >= 1, 'RS<=2': lambda f: f[2] <= 2, 'RA>=5': lambda f: f[3] >= 5, 'tHR0': lambda f: f[4] == 0, 'W': lambda f: f[0] >= 1,
    }
    E = {k: [1 if fn_(f) else 0 for f in F] for k, fn_ in ev.items()}
    n = len(F); pairs = []
    for a, b in itertools.combinations(ev.keys(), 2):
        pa = sum(E[a]) / n; pb = sum(E[b]) / n; pab = sum(1 for i in range(n) if E[a][i] and E[b][i]) / n
        if pa in (0, 1) or pb in (0, 1): continue
        phi = (pab - pa * pb) / math.sqrt(pa * (1 - pa) * pb * (1 - pb))
        pairs.append({'a': a, 'b': b, 'pa': round(pa, 3), 'pb': round(pb, 3), 'pab': round(pab, 3), 'indep': round(pa * pb, 3), 'ratio': round(pab / (pa * pb), 3) if pa * pb > 0 else None, 'phi': round(phi, 3)})
    pairs.sort(key=lambda x: -abs(x['phi']))
    out['corr'][key] = {'n': n, 'top': pairs[:12], 'nPairs': len(pairs), 'absPhiGe0_2': sum(1 for p in pairs if abs(p['phi']) >= 0.2)}
    # (2) 先読み：候補ごとの次の試合の特徴の平均。候補の間の分散 vs 候補の中の分散 / M（一元配置の F）
    la = []
    for L in d['las']:
        cs = [c for c in L['cands'] if c.get('samples')]
        if len(cs) < 2: continue
        row = {'g': L['g'], 'k': len(cs), 'm': len(cs[0]['samples']), 'spNext': sorted(set(s['sp'] for c in cs for s in c['samples'])), 'feat': {}}
        for j, cid in enumerate(ids):
            grp = [[num(s['f'][j]) for s in c['samples']] for c in cs]
            allv = [v for g_ in grp for v in g_]; gm = st.mean(allv)
            k = len(grp); N_ = len(allv)
            ssb = sum(len(g_) * (st.mean(g_) - gm) ** 2 for g_ in grp); ssw = sum(sum((v - st.mean(g_)) ** 2 for v in g_) for g_ in grp)
            if ssw == 0: Fv = None if ssb == 0 else float('inf')
            else: Fv = (ssb / (k - 1)) / (ssw / (N_ - k))
            row['feat'][cid] = {'means': [round(st.mean(g_), 2) for g_ in grp], 'F': (round(Fv, 2) if Fv not in (None, float('inf')) else Fv)}
        la.append(row)
    out['la'][key] = la
# 先読みのまとめ：F の臨界値（k=4, N=48 → df 3, 44；5% ≈ 2.82）を超えた特徴の割合
crit = 2.82; tot = 0; sig = 0; sigList = {}
for key, la in out['la'].items():
    for row in la:
        for cid, x in row['feat'].items():
            if x['F'] is None: continue
            tot += 1
            if x['F'] == float('inf') or x['F'] > crit: sig += 1; sigList.setdefault(cid, 0); sigList[cid] += 1
out['laSummary'] = {'tests': tot, 'sig5pct': sig, 'expectedByChance': round(0.05 * tot, 1), 'byFeature': sigList}
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1, default=str)
print(json.dumps(out['laSummary'], ensure_ascii=False))
for key, c in out['corr'].items(): print(key, c['n'], 'pairs', c['nPairs'], '|phi|>=0.2:', c['absPhiGe0_2'], [ (p['a'], p['b'], p['phi'], p['ratio']) for p in c['top'][:5]])
