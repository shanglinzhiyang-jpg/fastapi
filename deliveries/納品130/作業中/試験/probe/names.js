const path=require('path'); const [HD,SAVE]=process.argv.slice(2); const { DotHeadless } = require(path.join(HD,'headless-api.js'));
(async()=>{ const h=new DotHeadless({seed:1,quiet:true}); h.loadSave(SAVE); const N=h._N(); const P=N.L.players; const my=h._myTeam(N);
 const cnt={}; for(const k of Object.keys(P)){ const n=P[k]&&P[k].n; if(n) (cnt[n]=cnt[n]||[]).push(k); }
 const dup=Object.entries(cnt).filter(([n,a])=>a.length>1).slice(0,3); const p78=P.p78.n;
 const out=[]; const t=async(label,cond)=>{ const r=await h.run({command:'campaignPlan',args:{spec:{period:{games:3},conditions:[cond]}}}); out.push([label, r.ok, r.ok? r.plan? null : (r.conditions||r.out&&r.out.conditions||[]).map(c=>c.player) : r.error.code, r.ok? JSON.stringify((r.conditions||[]).map(c=>[c.player,c.name])) : r.error.message.slice(0,80)]); };
 await t('id', {type:'batter',stat:'H',player:'p78',op:'ge',value:1});
 await t('name:'+p78, {type:'batter',stat:'H',player:p78,op:'ge',value:1});
 if(dup[0]) await t('dup:'+dup[0][0]+'('+dup[0][1].join(',')+')', {type:'batter',stat:'H',player:dup[0][0],op:'ge',value:1});
 await t('none', {type:'batter',stat:'H',player:'ありえない名前',op:'ge',value:1});
 await t('carryIn', {type:'batter',stat:'hitGames',player:'p78',op:'ge',value:2,carryIn:3});
 for(const o of out) process.stdout.write(JSON.stringify(o)+'\n'); process.exit(0); })().catch(e=>{process.stdout.write('ERR '+e.stack+'\n');process.exit(1)});
