const { boot, newMgrGame, days } = require('./lib');
(async () => {
  const [file, nd, runs] = process.argv.slice(2);
  for (let k = 0; k < +runs; k++) {
    const { b, p, ev } = await boot(file); if (process.env.PORT) await p.setViewportSize({ width: 390, height: 844 });
    await newMgrGame(p, { team: 'T', league: { T: 1987 } }); await days(p, +nd);
    const r = await ev(`(()=>{ const N=CUR_N,S=N.S,Z=S.tm, bat={}, where={};
      for (const id of Z.order){ const G=Z.games[id]; if(!G||!G.f) continue; for(const t of [G.h,G.a]){ const X=G.x&&G.x[t]; if(!X) continue; for(const row of [...X.st,...X.subs]){ bat[row[0]]=(bat[row[0]]||0)+1; (where[row[0]]=where[row[0]]||[]).push([id,G.k,t,row[1]]); } } }
      const bad=[]; for(const id in bat){ const p=tmP(N,id), L=Z.load[id]; if(!p||p.pos==='P') continue; if(!L||num(L.n)!==bat[id]) { const W=where[id], per={}; for(const w of W) per[w[0]]=(per[w[0]]||0)+1; const dupG=Object.entries(per).filter(([k,v])=>v>1).slice(0,4).map(([k,v])=>[k,v,Z.games[k].x[Z.games[k].h].st.concat(Z.games[k].x[Z.games[k].h].subs).filter(r=>r[0]===id).length, Z.games[k].x[Z.games[k].a].st.concat(Z.games[k].x[Z.games[k].a].subs).filter(r=>r[0]===id).length, Z.games[k].h, Z.games[k].a]); const teams={}; for(const w of W) teams[w[2]]=(teams[w[2]]||0)+1; bad.push({id, n:shortName(p), team:p.team, pos:p.pos, rows:bat[id], games:Object.keys(per).length, loadN:L&&L.n, teams, dupG, y:S.y, orderLen:Z.order.length, firstIds:Z.order.slice(0,2)}); } }
      return {done:S.done, bad}; })()`);
    console.log(JSON.stringify(r));
    await b.close();
  }
})();
