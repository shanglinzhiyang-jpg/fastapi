# 2689web.com の2007年セ・リーグ6球団のページ（rt/cache2689 に保存したもの）から、チーム計（打撃・投手・守備）を読み、順位を数える（チーム特性「ヤクルトの競り負け」のもと）
import re,html,json
def text(f):
    s=open(f,encoding='utf-8',errors='replace').read()
    t=re.sub(r'<script.*?</script>|<style.*?</style>','',s,flags=re.S)
    t=re.sub(r'<br\s*/?>','\n',t); t=re.sub(r'</(tr|p|div|h\d|li)>','\n',t); t=re.sub(r'<[^>]+>',' ',t); t=html.unescape(t)
    t=re.sub(r'[ \t　]+',' ',t); t=re.sub(r'\n\s*\n+','\n',t); return t
R={}
for tm in ['swallows','giants','dragons','tigers','baystars','carp']:
    t=text(f'rt/cache2689/2007_{tm}.html')
    cs=[m.start() for m in re.finditer('チーム計',t)]
    b=t[cs[0]:cs[0]+300].split(); p=t[cs[1]:cs[1]+300].split(); d=t[cs[2]:cs[2]+100].split()
    # batting: チーム計 G PA AB R H 2B 3B HR TB RBI SB CS SH SF BB IBB | HBP SO GDP ? ? E AVG OBP SLG OPS
    bat=dict(R=int(b[4]),H=int(b[5]),HR=int(b[8]),SB=int(b[11]),BB=int(b[15]),SO=int(b[18]),avg=b[22],obp=b[23],slg=b[24],ops=b[25])
    # pitching: チーム計 G GS GF CG SHO NoBB W L S H IP BF AB H HR BB | HBP SO WP BK R ER ERA WHIP
    pit=dict(W=int(p[7]),L=int(p[8]),SV=int(p[9]),HLD=int(p[10]),IP=p[11],HA=int(p[14]),HRA=int(p[15]),BBA=int(p[16]),SOp=int(p[18]),RA=int(p[21]),ER=int(p[22]),era=p[23],whip=p[24])
    fld=dict(E=int(d[3]),fpct=d[5])
    R[tm]=dict(bat=bat,pit=pit,fld=fld); print(tm,bat,pit,fld)
json.dump(R,open('ys7_cl2007_totals.json','w'),ensure_ascii=False)
for k,key,rev in [('avg','bat',True),('ops','bat',True),('R','bat',True),('HR','bat',True),('era','pit',False),('RA','pit',False),('E','fld',False),('SV','pit',True)]:
    sec='bat' if key=='bat' else key
    L=sorted(R, key=lambda x: float(R[x][sec][k]), reverse=rev)
    print(k, [(x,R[x][sec][k]) for x in L], 'swallows rank', L.index('swallows')+1)
