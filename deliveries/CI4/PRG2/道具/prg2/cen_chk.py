import json,gzip,re,sys,collections
C=re.compile('中央|真ん中')
for h in sys.argv[2:]:
    n=both=onlyNew=0; ex=[]; byV=collections.Counter(); zone=collections.Counter()
    for line in gzip.open(f'{sys.argv[1]}/{h}.games.jsonl.gz','rt',encoding='utf-8'):
        g=json.loads(line)
        for r in g['rows']:
            for y in r[10] or []:
                vid,full,orig=y[1],y[4],y[5]
                if '/' not in (vid or ''): continue
                if C.search(full):
                    n+=1; byV[vid]+=1; zone[(str(r[7]),str(r[8]))]+=0
                    if C.search(orig or ''): both+=1
                    else:
                        onlyNew+=1
                        if len(ex)<4: ex.append((r[0],r[5],r[6],r[7],r[8],vid,orig,full))
    print(h,'newCenterWord',n,'origAlsoCenter',both,'onlyNew',onlyNew, dict(byV.most_common(6)))
    for e in ex: print('  ',json.dumps(e,ensure_ascii=False)[:420])
