# CI4 第2段.2c-1 の追加（試しの写真を見たあと・試験の前）：行の折り返しを「言葉のまとまり」の間でする。書いた時刻はファイルの保存の時刻を見ること。
# python3 -I fix22c1b.py <mods_f1>：fix22c1.py で作った mods_f1 の tm_O53_99_zzci4a.js をその場で直す（どれも1か所だけにあることを確かめる）。
# 試しの写真（out/ci4f1/try1）で「前の打席：…（内外は前田から／見て）」「…首振り0回（図では／最初のサインと同じ所）」「…球数12　／カウント0－0」と、まとまりの途中で折れていた。
# lineU(k, まとまりの配列, 色, 大きさ)：まとまりの間で折る。次の行は「　」1つ下げて始める（lineKV の値の行と同じ下げ方）。1つのまとまりが幅より長いときだけ、前からの wrapT で折る。
# k===false：印なし・x=10・幅 W-22（line と同じ）。k が 'first'・'agreed'：1行目の頭に印・x=30・幅 W-42（lineI と同じ）。表示する言葉と数は前と同じ（並べ方だけ）。
import sys, os
d = sys.argv[1]
F = os.path.join(d, 'tm_O53_99_zzci4a.js'); s = open(F, encoding='utf-8').read()
if 'const lineU=(k,us,col,sz)' in s: sys.exit('ALREADY')
def one(a, b, what):
    global s
    if s.count(a) != 1: sys.exit('FIX_FAIL %s count=%d' % (what, s.count(a)))
    s = s.replace(a, b)
KVI = "lineKVI=(k,a,b,col,sz)=>{if(K.tw(a+'　'+b,sz)<=W-42)lineI(k,a+'　'+b,col,sz);else{lineI(k,a,col,sz);lineI(null,'　'+b,col,sz);}};"
one(KVI, KVI + "/* CI4 第2段.2c-1（試しの写真のあと）：まとまりの間で折る行。次の行は「　」1つ下げる */const lineU=(k,us,col,sz)=>{const ux=k===false?10:30,uw=k===false?W-22:W-42,out=[];let cur='';for(let u of us){if(!u)continue;if(cur&&K.tw(cur+u,sz)>uw){out.push(cur);cur='';}if(!cur){u=u.replace(/^　+/,'');if(out.length)u='　'+u;}if(!cur&&K.tw(u,sz)>uw){const p=wrapT(u,uw,sz);for(let i=0;i<p.length-1;i++)out.push(p[i]);cur=p[p.length-1];}else cur+=u;}if(cur)out.push(cur);out.forEach((part,i)=>{if(i===0&&k)ico(k,18,y2+(sz?Math.round(sz/2):8)+1);K.text(part,ux,y2,col||P.ink,sz?{size:sz}:undefined);y2+=sz?sz+5:21;});};", 'lineU')
one("lineKVI('agreed',(d?'次球の':'直近の')+ci4L.rows[0].label,ci4L.rows[0].v+(shown.initial.z===shown.agreed.z?'（図では最初のサインと同じ所）':''),'#a5eeee');",
    "lineU('agreed',[(d?'次球の':'直近の')+ci4L.rows[0].label].concat(('　'+ci4L.rows[0].v).split(/(?=　)/),[shown.initial.z===shown.agreed.z?'（図では最初のサインと同じ所）':'']),'#a5eeee');", 'agreed CI4')
one("lineI('agreed','合意　'+(PT_N[shown.agreed.t]||shown.agreed.t)+'・'+lvCourse(shown.agreed.z,hand)+'　首振り'+shown.rejects+'回'+(shown.initial.z===shown.agreed.z?'（図では要求と同じ所）':''),'#a5eeee');",
    "lineU('agreed',['合意','　'+(PT_N[shown.agreed.t]||shown.agreed.t)+'・'+lvCourse(shown.agreed.z,hand),'　首振り'+shown.rejects+'回',shown.initial.z===shown.agreed.z?'（図では要求と同じ所）':''],'#a5eeee');", 'agreed old')
one("if(ci4Last)line('前の打席：'+lvName(V,ci4Last.bid)+'への最後の球（内外は'+lvName(V,ci4Last.bid)+'から見て）',P.t2);",
    "if(ci4Last)lineU(false,['前の打席：'+lvName(V,ci4Last.bid)+'への最後の球','（内外は'+lvName(V,ci4Last.bid)+'から見て）'],P.t2);", 'prev PA')
one("line(pre+'投手 '+lvName(V,who.pid)+' × 捕手 '+(catcher?lvName(V,catcher):'未記録')+'　'+CI4_PCL+num(fielding.pc)+'　カウント'+num(V.cnt?.b)+'－'+num(V.cnt?.s),P.t2);",
    "lineU(false,[pre+'投手 '+lvName(V,who.pid)+' × 捕手 '+(catcher?lvName(V,catcher):'未記録'),'　'+CI4_PCL+num(fielding.pc)+'　カウント'+num(V.cnt?.b)+'－'+num(V.cnt?.s)],P.t2);", 'batRow')
open(F, 'w', encoding='utf-8').write(s); print('FIX22C1B_OK')
