// 納品132 選手の状態の調べの集計（state.js の出力）。使い方: node state_an.js out.json a.json ...
const fs=require('fs');const [out,...fl]=process.argv.slice(2);const R={};
const corr=(x,y)=>{const n=x.length;if(n<5)return null;const mx=x.reduce((a,b)=>a+b,0)/n,my=y.reduce((a,b)=>a+b,0)/n;let sxy=0,sx=0,sy=0;for(let i=0;i<n;i++){sxy+=(x[i]-mx)*(y[i]-my);sx+=(x[i]-mx)**2;sy+=(y[i]-my)**2;}return sx&&sy?+(sxy/Math.sqrt(sx*sy)).toFixed(3):null;};
for(const f of fl){const d=JSON.parse(fs.readFileSync(f,'utf8')),a=d.rows,G=a.length-1;const o={games:G};
 // 先発投手（GS が増えた投手）
 const st=[];const predRot=[];for(let g=0;g<G;g++){const p=a[g],q=a[g+1];let s=null;for(const id in q.pGS)if((q.pGS[id]||0)>(p.pGS[id]||0))s=id;st.push(s);predRot.push(typeof p.rot==='number'&&p.pit?p.pit[p.rot]:null);}
 const per=k=>{let n=0,m=0;for(let g=k;g<G;g++){if(!st[g]||!st[g-k])continue;n++;if(st[g]===st[g-k])m++;}return n?+(m/n).toFixed(3):null;};
 o.starter={distinct:new Set(st.filter(Boolean)).size,sameAs5ago:per(5),sameAs6ago:per(6),sameAs7ago:per(7),rotPointerHit:+(st.filter((s,g)=>s&&s===predRot[g]).length/st.filter(Boolean).length).toFixed(3)};
 // 「前の 6 試合のどれかで先発しなかった先発投手のうち、いちばん長く空いた投手」で次の先発を当てる
 let hit=0,n=0;for(let g=6;g<G;g++){const last={};for(let k=0;k<g;k++)if(st[k])last[st[k]]=k;const pool=Object.keys(last).filter(id=>st.slice(Math.max(0,g-12),g).includes(id));if(!pool.length||!st[g])continue;pool.sort((x,y)=>last[x]-last[y]);n++;if(pool[0]===st[g])hit++;}o.starter.longestRestHit=n?+(hit/n).toFixed(3):null;
 // 捕手（pos C で PA が一番増えた選手＝先発の捕手とみる）
 const cs=[];for(let g=0;g<G;g++){const p=a[g],q=a[g+1];let best=null,bp=0;for(const id in q.bPA)if(q.pos[id]==='C'){const d=(q.bPA[id]||0)-(p.bPA[id]||0);if(d>bp){bp=d;best=id;}}cs.push(best);}
 const cnt={};cs.forEach(c=>{if(c)cnt[c]=(cnt[c]||0)+1});let same=0,sn=0;for(let g=1;g<G;g++){if(cs[g]&&cs[g-1]){sn++;if(cs[g]===cs[g-1])same++;}}o.catcher={share:cnt,sameAsPrev:sn?+(same/sn).toFixed(3):null};
 // 野手のレギュラー：PA 3 以上の試合の割合と、疲労（試合の前）との関係
 const bat=Object.keys(a[0].bPA).filter(id=>a[0].pos[id]!=='P');const reg=[];const fx=[],fy=[],hx=[],hy=[],ax=[],ay=[];
 for(const id of bat){let s=0;const starts=[];for(let g=0;g<G;g++){const d=(a[g+1].bPA[id]||0)-(a[g].bPA[id]||0);starts.push(d>=3?1:0);s+=d>=3?1:0;}
  if(s>=0.5*G){reg.push([id,+(s/G).toFixed(2)]);for(let g=0;g<G;g++){if(a[g].fat[id]!=null){fx.push(a[g].fat[id]);fy.push(starts[g]);}
    const pa=(a[g+1].bPA[id]||0)-(a[g].bPA[id]||0),h=(a[g+1].bH[id]||0)-(a[g].bH[id]||0);if(pa>=3&&a[g].fm[id]!=null){hx.push(a[g].fm[id]);hy.push(h/pa);}
    if(g>0){const pa0=(a[g].bPA[id]||0)-(a[g-1].bPA[id]||0),h0=(a[g].bH[id]||0)-(a[g-1].bH[id]||0);if(pa>=3&&pa0>=3){ax.push(h0/pa0);ay.push(h/pa);}}}}}
 o.regulars={n:reg.length,startRate:reg,corrFatigueStart:corr(fx,fy),corrFormHitRate:corr(hx,hy),lag1HitRate:corr(ax,ay),nForm:hx.length};
 // 一軍の顔ぶれの変化・けが
 let mv=0;for(let g=0;g<G;g++){const A=new Set([...a[g].bat,...a[g].pit]),Bq=new Set([...a[g+1].bat,...a[g+1].pit]);for(const x of Bq)if(!A.has(x))mv++;}o.rosterInPer10=+(mv/G*10).toFixed(2);
 let inj=0;for(let g=0;g<G;g++)for(const id in a[g+1].inj)if(a[g+1].inj[id]>0&&!(a[g].inj[id]>0))inj++;o.newInjuries=inj;
 R[d.save]=o;}
fs.writeFileSync(out,JSON.stringify(R,null,1));console.log(JSON.stringify(R,null,1).slice(0,3500));process.exit(0);
