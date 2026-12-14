// 納品132 採用の決め方（設計と合格基準 5.）：調整用の全部の組で G と G−x をくらべる。使い方: node adopt.js <dir> <out.json> [adopt]
const fs=require('fs'),path=require('path');const [DIR,OUT]=process.argv.slice(2);const R={};
const lv=r=>{const s=r&&r.start;if(!s)return null;const st=s.status,res=s.final&&s.final.result;const P=st==='partial';return {H:(st==='achieved'||(P&&(res==='achievedHardHigh'||res==='achievedHard')))?1:0,HH:(st==='achieved'||(P&&res==='achievedHardHigh'))?1:0,A:st==='achieved'?1:0};};
for(const f of fs.readdirSync(DIR).filter(f=>/__.+\.json$/.test(f))){const [set,v]=f.replace(/\.json$/,'').split('__');let r;try{r=JSON.parse(fs.readFileSync(path.join(DIR,f),'utf8'));}catch(e){continue;}
 const L=r.ledger||[];const tr=L.map(g=>g.tried||0).sort((a,b)=>a-b);const q=p=>tr.length?tr[Math.min(tr.length-1,Math.floor(p*tr.length))]:0;
 (R[set]=R[set]||{})[v]={...lv(r),E:r.E,tries:r.used&&r.used.tries,la:r.used&&r.used.la||0,rb:r.used&&r.used.rebuilds,status:r.start&&r.start.status,result:r.start&&r.start.final&&r.start.final.result,mx:tr.length?tr[tr.length-1]:0,p95:q(0.95),med:q(0.5),sec:r.ms?Math.round(r.ms/1000):null,rss:r.maxRssMB,verify:r.verify&&r.verify.ok,iwWorse:r.asc&&r.asc.iw?r.asc.iw.worse:0,iwHolds:r.asc&&r.asc.iw?r.asc.iw.holds:0,laRun:r.asc?r.asc.laRun:0,laChg:r.asc?r.asc.laChg:0};}
const V=process.argv[4]==='adopt'?['G','G-injWait']:['G','G-laGate','G-defer','G-dep','G-modes','G-stage','G-injWait'];/* adopt：採った部品だけの G と G−injWait だけ（t3） */const sets=Object.keys(R).sort();const complete=sets.filter(s=>V.every(v=>R[s][v]));
const tot=v=>{const t={sets:0,H:0,HH:0,A:0,E:0,la:0,iwWorse:0,iwHolds:0};for(const s of complete){const x=R[s][v];t.sets++;t.H+=x.H;t.HH+=x.HH;t.A+=x.A;t.E+=x.E;t.la+=x.la;t.iwWorse+=x.iwWorse||0;t.iwHolds+=x.iwHolds||0;}return t;};
const T={};for(const v of V)T[v]=tot(v);const safe=new Set(['laGate','dep']);const dec={};
for(const v of V.slice(1)){const x=v.slice(2),g=T.G,o=T[v];const noDrop=g.H>=o.H&&g.HH>=o.HH;const ratio=o.E?g.E/o.E:null;const more=(g.H+g.HH+g.A)>(o.H+o.HH+o.A)&&g.H>=o.H&&g.HH>=o.HH;
 let adopt,why;if(x==='injWait'){const wr=['TS_W_L2018_9103','TS_W_L2018_9104'].map(k=>R[k]&&R[k].G?R[k].G.status:null);const wOk=wr.every(z=>z==='achieved');adopt=wOk&&noDrop&&g.A>=o.A&&g.iwWorse===0;why=`W-reg（調整用 TS の同じ組の G）：9103 ${wr[0]}・9104 ${wr[1]}（達成＝全部の条件 achieved と読む）。保留で悪くなった試合 ${g.iwWorse}。達成 H ${g.H}/${o.H}・HH ${g.HH}/${o.HH}・全部 ${g.A}/${o.A}。ほかの部品を採らないときは、採った部品だけの G で W-reg を流しなおして決めなおす`;}
 else if(!noDrop){adopt=false;why='HARD か HARD+HIGH の数が減る';}
 else if(ratio!=null&&ratio<=0.98){adopt=true;why='E が 2% 以上少なく、達成が減らない';}
 else if(ratio!=null&&ratio<1.02&&more){adopt=true;why='E が同じ（±2% 未満）で達成が多い';}
 else if(safe.has(x)&&g.A>=o.A){adopt=true;why='安全のための部品：達成（HARD・HARD+HIGH・全部の条件）が減らないので採る（E は '+(ratio>=1?'増える':'ほぼ同じ')+'。原因を書く）';}
 else if(safe.has(x)){adopt=false;why='安全のための部品だが、全部の条件を満たした数が減る（決め方 2. の「達成が減らなければ」を、HARD・HARD+HIGH・全部の条件のどれも減らないことと読む）';}
 else {adopt=false;why='E が 2% 以上は減らず、達成も多くない';}
 dec[x]={adopt,why,E:[g.E,o.E],ratio:ratio&&+ratio.toFixed(4),H:[g.H,o.H],HH:[g.HH,o.HH],A:[g.A,o.A]};}
const o={complete:complete.length,sets:sets.length,missing:sets.filter(s=>!complete.includes(s)).map(s=>[s,V.filter(v=>!R[s][v])]),totals:T,decision:dec,perSet:R};fs.writeFileSync(OUT,JSON.stringify(o,null,1));
console.log(JSON.stringify({complete:o.complete,sets:o.sets,totals:T,decision:dec},null,1));process.exit(0);
