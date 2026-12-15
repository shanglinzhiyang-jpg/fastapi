// 納品133 採用の決め方（設計と合格基準 5. の 1.）の関門を、調整用 80 組で調べる。
// verify は 132 の cmdf.js（CMD-03）と同じく、試合を始めた実行（j.start がある）だけで見る。計画の段階で止まった組（FG1〜3：矛盾・不可能、試合 0）は verify が無いので数えない（その組は CMD-16 で見る）。
// 使い方: node adopt133.js <label> [<label2> ...]  （tn/<組>__<label>.json を読む。C：132 の調整用は tn/*__C.json・132 の最終評価用は c132/f1/*__C.json。G4：c132/t3/*__G.json・c132/f1/*__G.json）
const S='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad',fs=require('fs');
const sets=fs.readFileSync(`${S}/c133/tn/sets80.txt`,'utf8').trim().split('\n').map(l=>{const [name,grp]=l.split(' ');return {name,grp};});
const rd=f=>{try{return JSON.parse(fs.readFileSync(f))}catch(e){return null}};
const path=(s,m)=>m==='C'?(s.grp==='t2'?`${S}/c133/tn/${s.name}__C.json`:`${S}/c132/f1/${s.name}__C.json`):m==='G4'?(s.grp==='t2'?`${S}/c132/t3/${s.name}__G.json`:`${S}/c132/f1/${s.name}__G.json`):`${S}/c133/tn/${s.name}__${m}.json`;
const sum=j=>{const st=j.start||{},cs=st.conditions||[];const ok=t=>cs.filter(c=>t.includes(c.tier)).every(c=>c.status==='met')?1:0;const E=typeof j.E==='number'?j.E:(j.E&&j.E.total);const iw=(st.asc&&st.asc.injWait)||{};return {E,h:ok(['HARD']),hh:ok(['HARD','HIGH']),a:ok(['HARD','HIGH','NORMAL','SOFT']),ver:!j.start||!!(j.verify&&j.verify.ok&&(j.verify.checks||[]).every(x=>x.ok)),worse:iw.worse||0,mx:Math.max(0,...(j.ledger||[]).map(g=>g.tried||0)),la:(st.lookahead||{}).games||0,lac:(st.lookahead||{}).changed||0,ms:j.ms||0};};
const labs=process.argv.slice(2);const M=['C','G4',...labs];const R={};let miss=0;
for(const m of M){R[m]={};for(const s of sets){const j=rd(path(s,m));if(!j){miss++;continue}R[m][s.name]=sum(j);}}
const tot=(m,f=()=>true)=>{const o={n:0,E:0,h:0,hh:0,a:0,ver:0,worse:0,la:0,lac:0,ms:0};for(const s of sets){if(!f(s))continue;const r=R[m][s.name];if(!r)continue;o.n++;for(const k of ['E','h','hh','a','worse','la','lac','ms'])o[k]+=r[k];o.ver+=r.ver?1:0;}return o;};
const easy=s=>R.C[s.name]&&R.C[s.name].a===1;
console.log('missing files',miss);
for(const m of M){const t=tot(m),e=tot(m,easy);console.log(m.padEnd(10),JSON.stringify(t),'easyE',e.E,'(n'+e.n+')');}
for(const m of labs){const t=tot(m),c=tot('C'),g=tot('G4'),e=tot(m,easy),ec=tot('C',easy);
  const gate={n80:t.n===80,h:t.h>=c.h&&t.h>=g.h,hh:t.hh>=c.hh&&t.hh>=g.hh,all:t.a>=c.a,E095:t.E<=0.95*c.E,easy105:e.E<=1.05*ec.E,worse0:t.worse===0,verify:t.ver===t.n};
  console.log(m,'E/C',(t.E/c.E).toFixed(4),'easyE/C',(e.E/ec.E).toFixed(4),'gate',JSON.stringify(gate),Object.values(gate).every(Boolean)?'PASS':'FAIL');
  const lost=sets.filter(s=>R[m][s.name]&&R.C[s.name]&&(R[m][s.name].hh<R.C[s.name].hh||R[m][s.name].hh<(R.G4[s.name]||{hh:0}).hh)).map(s=>s.name);console.log('  HH lost vs C or G4:',lost.join(' ')||'none');}
process.exit(0);
