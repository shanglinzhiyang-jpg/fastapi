import json, sys, glob, collections
f = sorted(glob.glob(sys.argv[1] + '/*.cpuprofile'))[0]
d = json.load(open(f)); nodes = {n['id']: n for n in d['nodes']}
par = {}
for n in d['nodes']:
    for c in n.get('children', []): par[c] = n['id']
dt = collections.Counter()
samples, deltas = d['samples'], d['timeDeltas']
for s, t in zip(samples, deltas): dt[s] += t
selfT = collections.Counter(); incl = collections.Counter(); total = sum(dt.values())
def name(n): cf = n['callFrame']; return cf['functionName'] or '(anon)', cf['url'].split('/')[-1], cf['lineNumber']
for nid, t in dt.items():
    n = nodes[nid]; selfT[name(n)[:2]] += t
    seen = set(); x = nid
    while x is not None:
        k = name(nodes[x])[:2]
        if k not in seen: incl[k] += t; seen.add(k)
        x = par.get(x)
print('total ms', round(total / 1000))
print('-- self top 25'); [print(round(t / 1000), k) for k, t in selfT.most_common(25)]
print('-- inclusive prg2*/getPitch*'); [print(round(t / 1000), k) for k, t in incl.most_common(400) if 'prg2' in k[0].lower() or 'PitchReason' in k[0] or 'garbage' in k[0] or k[0] in ('JSON.stringify', 'stringify', 'parse')][:40]
