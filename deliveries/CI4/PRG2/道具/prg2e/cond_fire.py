import gzip,json,sys,collections,csv
M='/home/user/fastapi/deliveries/CI4/PRG2/辞書/移行表_R.tsv'
rows=list(csv.DictReader(open(M,encoding='utf-8'),delimiter='\t'))
C=collections.Counter()
for p in sys.argv[1:]:
    with gzip.open(p,'rt',encoding='utf-8') as f:
        for ln in f:
            g=json.loads(ln)
            for x in g['rows']:
                for y in x[10]:
                    if y[0].startswith('R.'): C[y[0]]+=1
# 新しい文面（PRG-1）がある規則
new=collections.Counter()
for fn in ('文面_A.tsv','文面_B.tsv','文面_C.tsv'):
    for r in csv.DictReader(open('/home/user/fastapi/deliveries/CI4/PRG2/辞書/新/'+fn,encoding='utf-8'),delimiter='\t'):
        new[r.get('meaningId','')]+=1
cond=collections.defaultdict(list)
for r in rows:
    for c in r['conds'].split(','):
        if c: cond[c].append(r['meaningId'])
json.dump({'fire':C,'new':new},open(sys.argv[0].replace('.py','.json'),'w'),ensure_ascii=False)
print('conds',len(cond))
for c,ms in sorted(cond.items(),key=lambda t:-sum(C[m] for m in t[1])):
    tot=sum(C[m] for m in ms)
    print('%-16s rules %3d fired %7d  %s'%(c,len(ms),tot,' '.join('%s:%d%s'%(m[2:],C[m],('+%d'%new[m]) if new[m] else '') for m in sorted(ms,key=lambda m:-C[m])[:8])))
