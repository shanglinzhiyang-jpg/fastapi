const { boot, newMgrGame, days } = require('./lib');
(async () => {
  const { b, p, errs, ev } = await boot(process.argv[2]);
  await newMgrGame(p, { team: 'T', league: { T: 1987 } });
  await ev(`(()=>{ const N=CUR_N,K=N.mgr,tid=K.team; K.ord.dh=kmAutoOrder(N,tid,true); K.ord.nodh=kmAutoOrder(N,tid,false); tmCfg(N).rest='auto'; window.__pa={}; window.__miss=[];
    const o=simGame; simGame=function(ctx,H,A,opt){ const res=o.apply(this,arguments); try{ for(const id of Object.keys(res.bl||{})){ const q=N.L.players[id]; if(q&&q.team===tid&&q.pos!=='P'){ window.__pa[id]=(window.__pa[id]||0)+(res.bl[id][0]>0?1:0); const rows=(res.app&&res.app[tid])||[]; if(!rows.some(r=>r[0]===id)) window.__miss.push({id, n:shortName(q), bl:res.bl[id], appTeams:Object.keys(res.app||{}), H:H.id, A:A.id}); } } }catch(e){} return res; }; return 1; })()`);
  await days(p, 45);
  console.log(JSON.stringify(await ev(`(()=>{ const N=CUR_N,S=N.S,L=S.tm.load,out=[]; for(const id in window.__pa){ const l=L[id]; if(!l||l.npa!==window.__pa[id]) out.push({n:tmName(N,id), harness:window.__pa[id], npa:l&&l.npa, n2:l&&l.n, G:S.bs[id]&&S.bs[id][0]}); } return {mismatch:out, miss:window.__miss.slice(0,5)}; })()`), null, 1));
  await b.close();
})();
