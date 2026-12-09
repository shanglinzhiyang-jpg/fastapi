import gzip,json,sys,collections,csv
M='/home/user/fastapi/deliveries/CI4/PRG2/辞書/移行表_R.tsv'
rows=list(csv.DictReader(open(M,encoding='utf-8'),delimiter='\t'))
st={r['meaningId']:int(r['style']) for r in rows}; nt={r['meaningId']:int(r['nTemplates']) for r in rows}
ph={r['meaningId']:r['phase'] for r in rows}
C=collections.Counter(); byS=collections.Counter(); tot=0
for p in sys.argv[1:]:
    with gzip.open(p,'rt',encoding='utf-8') as f:
        for ln in f:
            g=json.loads(ln)
            for x in g['rows']:
                for y in x[10]:
                    m=y[0]
                    if not m.startswith('R.'): continue
                    tot+=1; C[m]+=1
                    s=st.get(m,-1); byS[s]+=1
print('total',tot)
for s in range(-1,14): print('style',s,byS[s],round(byS[s]/tot*100,2))
names=['投手の感覚','早めの勝負','前球の伏線','弱点分析','失投幅を見て勝負','状況適応','事前スカウト','投手の立て直し','次打席への布石','有効球の反復','守備の活用','アウトから逆算','仮説の更新','決め球の活用']
for s in range(14):
    fired=[(m,C[m],nt[m],ph[m]) for m in st if st[m]==s]
    fired.sort(key=lambda t:-t[1])
    print('S%d %s fired %d/15'%(s,names[s],sum(1 for t in fired if t[1]>0)), ' '.join('%s:%d/%d%s'%(t[0][2:],t[1],t[2],'' if t[3]=='request' else '[a]') for t in fired))
