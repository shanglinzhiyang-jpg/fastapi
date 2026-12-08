# 理由の規則の条件のうち、CI4_COND_JP に日本語の名前が無いものについて、1035 の FinalFacts の式を出す（読むだけ）。
# 使い方：python3 -I condexpr.py <HTML> <CI4モジュール>
import sys, re, json
sys.path.insert(0, '')
H, M = sys.argv[1], sys.argv[2]
html = open(H, encoding='utf-8').read().split('\n')
exec(open(sys.argv[0].replace('condexpr.py', '../ci4b/factmap_split.py')).read()) if False else None
def split_top(s, start):
    out, d, cur, i, q = [], 0, '', start, None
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
fdef = next(l for l in html if l.startswith('function FinalFacts('))
names = {int(k): n for n, k in re.findall(r'this\.([A-Za-z0-9_]+)=p(\d+)\b', fdef)}
call = next(l for l in html if 'new FinalFacts(' in l)
args, _ = split_top(call, call.find('new FinalFacts(') + len('new FinalFacts('))
eng = {names[k]: args[k].strip() for k in names if k < len(args)}
rl = next(l for l in html if l.startswith('const FINAL_RULES='))
rules = json.loads(rl[len('const FINAL_RULES='):].rstrip().rstrip(';'))
conds = {}
for r in rules:
    for c in r[4]: conds[c] = conds.get(c, 0) + 1
src = open(M, encoding='utf-8').read()
i = src.find('CI4_COND_JP')
j = src.find('{', i)
body, _ = split_top(src, j + 1)
jp = set()
for part in body:
    m = re.match(r'^\s*([A-Za-z0-9_]+)\s*:', part)
    if m: jp.add(m.group(1))
miss = sorted(c for c in conds if c not in jp)
print('条件', len(conds), '・名前あり', len(conds) - len(miss), '・名前なし', len(miss))
for c in miss:
    # 規則の例文（その条件を使う最初の規則の最初の文）
    ex = next(r for r in rules if c in r[4])
    print(f'{c}\t{eng.get(c, "（FinalFacts に無い）")}\t[{ex[0]}: {ex[6][0][1]}]')
