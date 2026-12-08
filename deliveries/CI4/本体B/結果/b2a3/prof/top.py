import json, sys, collections, glob, os
for d in sys.argv[1:]:
    f = glob.glob(os.path.join(d, '*.cpuprofile'))[0]
    p = json.load(open(f))
    nodes = {n['id']: n for n in p['nodes']}
    dt = collections.Counter()
    tot = 0
    for sid, t in zip(p['samples'], p['timeDeltas']):
        n = nodes[sid]; cf = n['callFrame']; k = cf['functionName'] or '(anon)'
        dt[k] += t; tot += t
    want = ['termBest', 'cmpPre', 'cmpApply', 'guardLead', 'pickLead', 'leadOptions', 'leadSituation', 'maskTargets', 'contOn', 'leadStyleTerms', 'duelCounter']
    print(os.path.basename(d), 'total ms', round(tot / 1000), ' '.join(f'{k}={round(dt[k]/1000)}' for k in want))
    print('  top:', ', '.join(f'{k}:{round(v/1000)}' for k, v in dt.most_common(12)))
