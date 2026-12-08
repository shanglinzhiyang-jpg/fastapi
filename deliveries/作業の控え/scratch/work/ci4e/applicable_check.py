# CI4 第2段.1 の調べ：finalApplicable の式が「rule[4] の条件 c について f[c] がすべて真」かを、415 規則すべてで照らす（読むだけ）。
# python3 -I applicable_check.py <dot-npb.html>
import sys,re,json
L=open(sys.argv[1],encoding='utf-8').read().split('\n')
k=next(i for i,x in enumerate(L) if x.startswith('const FINAL_RULES='))
rules=json.loads(L[k][len('const FINAL_RULES='):].rstrip().rstrip(';'))
a=next(i for i in range(k,k+50) if L[i].startswith('function finalApplicable('))
end=next(i for i in range(a,a+2000) if L[i].startswith('function finalFacts'))
txt='\n'.join(L[a:end]); uses=re.findall(r'if\(([^()]*)\)use\((\d+)\)',txt); seen=set(); bad=[]
for expr,idx in uses:
    idx=int(idx); seen.add(idx); toks=[t.strip() for t in expr.split('&&')]
    if not all(re.fullmatch(r'f\.\w+',t) for t in toks) or sorted(t[2:] for t in toks)!=sorted(rules[idx][4]): bad.append((idx,expr,rules[idx][4]))
print('FINAL_RULES の行',k+1,'finalApplicable の行',a+1)
print('規則',len(rules),'use の数',len(uses),'規則の数（重なりなし）',len(seen),'式と rule[4] の不一致',len(bad),'use の無い規則',len(set(range(len(rules)))-seen))
for b in bad[:20]: print('  ',b)
