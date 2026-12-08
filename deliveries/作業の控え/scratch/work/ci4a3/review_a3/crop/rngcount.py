import re, sys
def strip(t):
    t = re.sub(r'/\*.*?\*/', '', t, flags=re.S); return re.sub(r'(^|[^:])//[^\n]*', r'\1', t)
for f in sys.argv[1:]:
    s = strip(open(f, encoding='utf-8').read())
    print(f.split('/')[-1], {w: s.count(w) for w in ['Math.random', 'RND(', 'gauss(', 'chance(', 'sRand(', 'duelRandom', 'baseballRandom', 'lg.', 'ps.rng', 'Date.now', 'performance.now', '__rawNow']})
