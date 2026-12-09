import json, sys, glob, collections
def load(d):
    f = sorted(glob.glob(d + '/*.cpuprofile'))[0]
    j = json.load(open(f)); nodes = {n['id']: n for n in j['nodes']}
    dt = collections.Counter()
    for s, t in zip(j['samples'], j['timeDeltas']): dt[s] += t
    selfL = collections.Counter()
    for nid, t in dt.items():
        cf = nodes[nid]['callFrame']; selfL[(cf['functionName'] or '(anon)', cf['url'].split('/')[-1], cf['lineNumber'], cf['columnNumber'])] += t
    return selfL, sum(dt.values())
a, ta = load(sys.argv[1]); b, tb = load(sys.argv[2])
print('total', round(ta/1000), round(tb/1000), 'diff', round((ta-tb)/1000))
keys = set(a) | set(b)
diff = sorted(keys, key=lambda k: -(a.get(k, 0) - b.get(k, 0)))
print('-- biggest self increase call - nocall (ms)')
for k in diff[:30]: print(round((a.get(k,0)-b.get(k,0))/1000), round(a.get(k,0)/1000), round(b.get(k,0)/1000), k)
print('-- anon headless-api.js by line')
for k in sorted([k for k in keys if k[1]=='headless-api.js'], key=lambda k: -a.get(k,0))[:8]: print(round(a.get(k,0)/1000), round(b.get(k,0)/1000), k)
