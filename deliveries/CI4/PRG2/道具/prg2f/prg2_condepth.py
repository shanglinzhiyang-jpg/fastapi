import re, sys
t = open(sys.argv[1], encoding='utf-8').read()
def split_top(s):
    out, d, cur = [], 0, ''
    for ch in s:
        if ch in '([{': d += 1
        elif ch in ')]}':
            if d == 0: break
            d -= 1
        if ch == ',' and d == 0: out.append(cur); cur = ''
        else: cur += ch
    out.append(cur); return out
ids = lambda ex: set(re.findall(r'(?<![\w.$])([A-Za-z_$][\w$]*)', ex))
HSEQ = re.compile(r'(?<![\w$])h\.(?:repeat|cycle)\b')
a = t.index('function FinalFacts('); body = t[a:t.index('\n', a)]
name_of = {int(m.group(2)): m.group(1) for m in re.finditer(r'this\.(\w+)=p(\d+)\b', body)} or {int(m.group(2)): m.group(1) for m in re.finditer(r'(\w+)=p(\d+)\b', body)}
b = t.index('function finalFacts(st,o,policy){'); e = t.index('\nfunction ', b + 10); ff = t[b:e]
args = split_top(ff[ff.index('new FinalFacts(') + len('new FinalFacts('):])
loc = {}
for m in re.finditer(r'(?:const|let)\s+([^;]+);', ff):
    for part in split_top(m.group(1) + ')'):
        if '=' in part and not part.strip().startswith('{'):
            k, ex = part.split('=', 1); k = k.strip()
            if re.fullmatch(r'[A-Za-z_$][\w$]*', k): loc[k] = ex
def closure(seed):
    dep = set(seed); ch = True
    while ch:
        ch = False
        for k, ex in loc.items():
            if k not in dep and ids(ex) & dep: dep.add(k); ch = True
    return dep
dl, dv = closure({'l'}), closure({'v'})
hs = {k for k, ex in loc.items() if HSEQ.search(ex)}; dh = closure(hs) if hs else set()
out = {}
for i, ex in enumerate(args):
    n = name_of.get(i)
    if not n or n in ('h', 'l', 'v'): continue
    I = ids(ex)
    out[n] = ('any' if (HSEQ.search(ex) or I & dh) else 'v' if I & dv else 'l' if I & dl else '')
for k in sys.argv[2:]: print(k, out.get(k, '?'))
