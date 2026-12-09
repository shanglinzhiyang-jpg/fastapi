#!/usr/bin/env python3
# 計画 §10 D46 の (C)：1035 の FinalFacts（finalFacts が渡す位置の引数）を読み（読むだけ）、前の球 h.last（l）か前の前の球 h.prev（v）を読む条件の表を作る。
#   CI4 の ci4Facts の式からも同じ表を作り、2 つが同じかを見る（ちがえば終了コード 1）。書いた時刻は commit を見ること。
#   python3 -I prg2_lastconds.py <headless>/engine.js <out.tsv>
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
# 1035：FinalFacts の本体の「名前=pN」と、finalFacts の new FinalFacts( の N 番目の式
a = t.index('function FinalFacts('); body = t[a:t.index('\n', a)]
name_of = {int(m.group(2)): m.group(1) for m in re.finditer(r'this\.(\w+)=p(\d+)\b', body)}
if not name_of: name_of = {int(m.group(2)): m.group(1) for m in re.finditer(r'(\w+)=p(\d+)\b', body)}
b = t.index('function finalFacts(st,o,policy){'); e = t.index('\nfunction ', b + 10); ff = t[b:e]
args = split_top(ff[ff.index('new FinalFacts(') + len('new FinalFacts('):])
# finalFacts の中の局所の名前のうち、l・v から作る物（const x=…l… の形）
loc = {}
for m in re.finditer(r'(?:const|let)\s+([^;]+);', ff):
    for part in split_top(m.group(1) + ')'):
        if '=' in part and not part.strip().startswith('{'):
            k, ex = part.split('=', 1); k = k.strip()
            if re.fullmatch(r'[A-Za-z_$][\w$]*', k): loc[k] = ex
dep = {'l', 'v'}
# D46 の追記 3：h の中で直前の球の並びを表す欄（h.repeat＝同じ球種が続いた数、h.cycle＝球種が交互に来た並び）を読む条件も「前の球を読む」に数える。
#   1035 は指定の球のあと h を書きかえないので、表示の前の球（指定の球）とずれる（主張の表の審査：S.tan_cycle・S.tan_deceive）。球数の集計（h.slowSw など）は数えない
HSEQ = re.compile(r'(?<![\w$])h\.(?:repeat|cycle)\b')
changed = True
while changed:
    changed = False
    for k, ex in loc.items():
        if k not in dep and ids(ex) & dep: dep.add(k); changed = True
eng = {}
for i, ex in enumerate(args):
    n = name_of.get(i)
    if n and n not in ('h', 'l', 'v'): eng[n] = bool(ids(ex) & dep) or bool(HSEQ.search(ex))
# CI4 の ci4Facts
c = t.index('function ci4Facts(x, h, G, first) {'); cj = t.index('// 合意の段階の事実（finalNegotiate）', c); cb = t[c:cj]
cdep = {'l', 'v', 'last', 'lastTake', 'whiff', 'foul', 'miss', 'lastFast', 'bt'}
ci4 = {}
for p in split_top(cb[cb.index('const F = {') + len('const F = {'):]):
    p = re.sub(r'//[^\n]*', '', p).strip()
    if not p: continue
    k, ex = (p.split(':', 1) + [p])[:2] if ':' in p else (p, p)
    ci4[k.strip()] = bool(ids(ex) & cdep) or bool(HSEQ.search(ex))
common = sorted(set(eng) & set(ci4)); diff = [k for k in common if eng[k] != ci4[k]]
rows = sorted(k for k in eng if eng[k])
with open(sys.argv[2], 'w', encoding='utf-8') as f:
    f.write('条件\t1035が前の球を読む\tci4Factsが前の球を読む\n')
    for k in sorted(set(eng) | set(ci4)):
        if eng.get(k) or ci4.get(k): f.write(f'{k}\t{eng.get(k, "")}\t{ci4.get(k, "")}\n')
print('1035', len(eng), '条件のうち前の球を読む', len(rows), ':', ' '.join(rows))
print('ci4Facts とちがう:', diff, ' 1035 だけ:', sorted(k for k in eng if eng[k] and k not in ci4), ' ci4 だけ:', sorted(k for k in ci4 if ci4[k] and k not in eng))
sys.exit(1 if diff else 0)
