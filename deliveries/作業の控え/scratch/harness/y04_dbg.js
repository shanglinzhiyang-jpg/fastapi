const { boot, newMgrGame, days } = require('./lib');
(async () => { const file = process.argv[2], runs = []; for (let k = 0; k < 3; k++) { const { p, ev, errs } = await boot(file); await newMgrGame(p, { team: 'T', league: { T: 1987 } }); await days(p, 12);
  const r = await ev(`(()=>{ const N=CUR_N,S=N.S,K=N.mgr,tid=K.team,T=N.L.teams[tid]; const save=JSON.stringify({ord:K.ord,lk:K.lk}); K.ord.nodh=kmAutoOrder(N,tid,false); K.ord.dh=kmAutoOrder(N,tid,true);
      const ord=K.ord.nodh, ssI=ord.findIndex(o=>o.pos==='SS'); const benchC=T.bat.map(id=>N.L.players[id]).find(p=>p&&p.pos==='C'&&!ord.some(o=>o.id===p.id)&&!(p.inj>0)); if(!benchC||ssI<0){ K.ord=JSON.parse(save).ord; return {ok:false, skip:'no bench catcher', ssI, cats: T.bat.map(id=>N.L.players[id]).filter(p=>p&&p.pos==='C').map(p=>[p.n,p.inj,ord.some(o=>o.id===p.id)])}; }
      K.lk = K.lk||{}; K.lk.slot={}; K.lk.slot[ssI+1]=benchC.id; const ctx=mkGameCtx(N,S,tid,'G','R',S.curMd,S.done); const r=prepTeam(ctx, tid, false, {noRotate:true});
      const ps=r.pos[benchC.id], why=(r.tmWhy||[]).map(w=>w.t), warn=(r.tmWarn||[]).map(w=>w.t); const o=JSON.parse(save); K.ord=o.ord; K.lk=o.lk;
      return {ok: ps!=null && (ps!=='SS' || warn.length>0) && why.some(t=>/打順の固定/.test(t)), ps, why, warn, bench: benchC.n, inLineup: r.lineup.includes(benchC.id), md: ocpMd(N), done: S.done}; })()`); runs.push(r); }
  console.log(JSON.stringify(runs, null, 0).slice(0, 3000)); process.exit(0); })();
