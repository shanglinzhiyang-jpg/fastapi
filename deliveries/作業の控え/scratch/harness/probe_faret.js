const { boot, days } = require('./lib'); const fs = require('fs');
async function load(file, json, seed) { const B = await boot(file, { seed }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(300); return B; }
(async () => { const B = await load(process.argv[2], fs.readFileSync(process.argv[3], 'utf8'), 11);
  console.log(JSON.stringify(await B.ev(`(()=>{ const N=CUR_N,S=N.S,y=S.y; let el=0, ret=0, rel=0; const ages=[]; for (const t in N.L.teams){ const T=N.L.teams[t]; for (const id of [...T.bat,...T.pit,...(T.fb||[]),...(T.fp||[])]) { if(id==='ME') continue; const p=N.L.players[id]; const st=offFaStatus(N,id,y); if(!st||!st.dom) continue; el++; if(p.retAnn===y){ ret++; ages.push(p.age); } if(p.relN===y) rel++; } } return { md:S.curMd, y, el, ret, rel, ages:ages.sort((a,b)=>a-b) }; })()`)));
  process.exit(0); })();
