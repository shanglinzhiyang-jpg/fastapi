# 2689web.com の2007年セ・リーグ6球団のページ（rt/cache2689 に保存したもの）から、試合ごとの結果を読み、得失点・1点差・2点差以内・5点差以上の勝敗を数える（チーム特性「ヤクルトの競り負け」のもと）
import re,html,json,sys
def text(f):
    s=open(f,encoding='utf-8',errors='replace').read()
    t=re.sub(r'<script.*?</script>|<style.*?</style>','',s,flags=re.S)
    t=re.sub(r'<br\s*/?>','\n',t); t=re.sub(r'</(tr|p|div|h\d|li)>','\n',t); t=re.sub(r'<[^>]+>',' ',t); t=html.unescape(t)
    t=re.sub(r'[ \t　]+',' ',t); t=re.sub(r'\n\s*\n+','\n',t); return t
def games(f):
    t=text(f); G=[]; mon=None
    for ln in t.split('\n'):
        m=re.match(r'\s*(\d+)月：',ln)
        if m: mon=int(m.group(1)); continue
        m=re.match(r'\s*(\d+) ([○●△]) (\d+)-(\d+) (\S+) ?(\S*)',ln)
        if m and mon: G.append(dict(m=mon,d=int(m.group(1)),r=m.group(2),rs=int(m.group(3)),ra=int(m.group(4)),opp=m.group(5),p=m.group(6)))
    return G,t
out={}
for tm in ['swallows','giants','dragons','tigers','baystars','carp']:
    G,t=games(f'rt/cache2689/2007_{tm}.html')
    rec=re.search(r'(\d+)勝(\d+)敗(\d+)分（(\S+)位）',t)
    W=sum(g['r']=='○' for g in G); L=sum(g['r']=='●' for g in G); D=sum(g['r']=='△' for g in G)
    rs=sum(g['rs'] for g in G); ra=sum(g['ra'] for g in G)
    one=[g for g in G if abs(g['rs']-g['ra'])==1]
    o1=(sum(g['r']=='○' for g in one),sum(g['r']=='●' for g in one))
    two=[g for g in G if abs(g['rs']-g['ra'])<=2 and g['r']!='△']
    o2=(sum(g['r']=='○' for g in two),sum(g['r']=='●' for g in two))
    big=[g for g in G if abs(g['rs']-g['ra'])>=5]
    ob=(sum(g['r']=='○' for g in big),sum(g['r']=='●' for g in big))
    pyth=rs**1.83/(rs**1.83+ra**1.83)
    out[tm]=dict(rec=rec.groups() if rec else None,W=W,L=L,D=D,n=len(G),rs=rs,ra=ra,one=o1,le2=o2,blow5=ob,pythW=round(pyth*(W+L)),pyth=round(pyth,3))
    print(tm,out[tm])
json.dump(out,open('ys7_cl2007_games.json','w'),ensure_ascii=False)
