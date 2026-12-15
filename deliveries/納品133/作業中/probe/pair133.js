// 納品133：C の結果がある組だけで、ラベルごとの E・HH・全達成を対にして比べる（途中経過を見るため。採用の判定は adopt133.js）。
// 使い方: node pair133.js <label> [...]
const S=process.env.S||'/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad',fs=require('fs');
const sets=fs.readFileSync(`${S}/c133/tn/sets80.txt`,'utf8').trim().split('\n').map(l=>{const [name,grp]=l.split(' ');return {name,grp};});
const rd=f=>{try{return JSON.parse(fs.readFileSync(f))}catch(e){return null}};
const path=(s,m)=>m==='C'?(s.grp==='t2'?`${S}/c133/tn/${s.name}__C.json`:`${S}/c132/f1/${s.name}__C.json`):m==='G4'?(s.grp==='t2'?`${S}/c132/t3/${s.name}__G.json`:`${S}/c132/f1/${s.name}__G.json`):`${S}/c133/tn/${s.name}__${m}.json`;
const one=j=>{const cs=(j.start&&j.start.conditions)||[];const ok=t=>cs.filter(c=>t.includes(c.tier)).every(c=>c.status==='met')?1:0;return {E:j.E||0,hh:ok(['HARD','HIGH']),a:ok(['HARD','HIGH','NORMAL','SOFT'])}};
const labs=['G4',...process.argv.slice(2).filter(a=>!a.startsWith('--'))];
const rows=[];for(const s of sets){const c=rd(path(s,'C'));if(!c)continue;const r={s:s.name,C:one(c)};let all=true;for(const m of labs){const j=rd(path(s,m));if(!j){all=false;break}r[m]=one(j)}if(all)rows.push(r);}
const t=m=>rows.reduce((o,r)=>({E:o.E+r[m].E,hh:o.hh+r[m].hh,a:o.a+r[m].a}),{E:0,hh:0,a:0});
const tc=t('C');console.log('組',rows.length,'C',JSON.stringify(tc));
for(const m of labs){const x=t(m);console.log(m.padEnd(12),JSON.stringify(x),'E/C',(x.E/tc.E).toFixed(4),'HH<C',rows.filter(r=>r[m].hh<r.C.hh).map(r=>r.s).join(' ')||'-');}
if(process.argv.includes('--each'))for(const r of rows)console.log(r.s.padEnd(28),['C',...labs].map(m=>m+':'+r[m].E+'/'+r[m].hh+r[m].a).join(' '));
process.exit(0);
