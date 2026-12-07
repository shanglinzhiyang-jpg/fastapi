# CI4 の理由の検査（ci4Audit の F）の事実の式と、1035（FinalFacts）の同じ名前の事実の式を突き合わせる。読むだけ。
# 使い方：python3 -I factmap.py <HTML> <CI4モジュール>
import sys, re
H, M = sys.argv[1], sys.argv[2]
html = open(H, encoding='utf-8').read().split('\n')
def split_top(s, start):
    out, d, cur = [], 0, ''
    i = start
    q = None
    while i < len(s):
        ch = s[i]
        if q:
            cur += ch
            if ch == q and s[i-1] != '\\': q = None
            i += 1; continue
        if ch in '\'"`': q = ch; cur += ch; i += 1; continue
        if ch in '([{': d += 1
        if ch in ')]}':
            if d == 0: out.append(cur); return out, i
            d -= 1
        if ch == ',' and d == 0: out.append(cur.strip()); cur = ''; i += 1; continue
        cur += ch; i += 1
    return out, i
# 1035：this.NAME=pK と new FinalFacts( の引数
fdef = next(l for l in html if l.startswith('function FinalFacts('))
names = {int(k): n for n, k in re.findall(r'this\.([A-Za-z0-9_]+)=p(\d+)\b', fdef)}
call = next(l for l in html if 'new FinalFacts(' in l)
args, _ = split_top(call, call.find('new FinalFacts(') + len('new FinalFacts('))
eng = {names[k]: args[k].strip() for k in names if k < len(args)}
# CI4：const F = { ... } の中の 名前: 式
src = open(M, encoding='utf-8').read()
i = src.find('const F = {')
body, _ = split_top(src, i + len('const F = {'))
aud = {}
for part in body:
    part = part.strip()
    m = re.match(r'^([A-Za-z0-9_]+)\s*:\s*(.*)$', part, re.S)
    if m: aud[m.group(1)] = m.group(2).strip()
    elif re.match(r'^[A-Za-z0-9_]+$', part): aud[part] = part
norm = lambda e: re.sub(r'\s+', '', e).replace('num(', '(')
same = diff = 0
print('1035 の事実', len(eng), '・検査の事実', len(aud))
for n in aud:
    if n not in eng: print('NOENG', n, '=', aud[n][:120]); continue
    a, b = norm(aud[n]), norm(eng[n])
    if a == b: same += 1
    else:
        diff += 1
        # 検査の式が 1035 の別の名前の式と同じなら、その名前を出す
        other = [k for k, v in eng.items() if norm(v) == a]
        print('DIFF', n, '| 検査:', aud[n][:110], '| 1035:', eng[n][:110], '| 検査の式と同じ 1035 の名前:', other)
print('同じ', same, '・ちがう', diff)
