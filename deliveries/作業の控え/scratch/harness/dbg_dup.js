const { boot, newMgrGame, days } = require('./lib');
(async () => {
  const [file, total] = process.argv.slice(2);
  const { b, p, ev } = await boot(file);
  await newMgrGame(p, { team: 'T', league: { T: 1987 } });
  const seenDup = {};
  for (let d = 0; d < +total; d += 5) {
    await days(p, 5);
    const r = await ev(`(()=>{ const N=CUR_N||window.__game.state.npb, L=N.L, where={}; for (const t in L.teams){ const T=L.teams[t]; for (const k of ['bat','pit','fb','fp']) for (const id of (T[k]||[])) (where[id]=where[id]||[]).push(t+'.'+k); }
      const dup=Object.entries(where).filter(([id,w])=>w.length>1).map(([id,w])=>{ const q=L.players[id]; return {id, n:q&&q.n, team:q&&q.team, w, hist:q&&q.hist?q.hist.slice(-3):null}; });
      const bad=Object.entries(where).filter(([id,w])=>{ const q=L.players[id]; return q && w.length===1 && q.team && q.team!==w[0].split('.')[0]; }).slice(0,3).map(([id,w])=>({id,n:L.players[id].n,team:L.players[id].team,w}));
      return { day: window.__game.state.day, y:N.S&&N.S.y, md:N.S&&N.S.curMd, done:N.S&&N.S.done, dup, bad }; })()`);
    for (const x of r.dup) if (!seenDup[x.id]) { seenDup[x.id] = 1; console.log('DUP', JSON.stringify({ day: r.day, y: r.y, md: r.md, done: r.done, ...x })); }
    if (r.bad.length) console.log('TEAMFIELD', JSON.stringify({ day: r.day, y: r.y, bad: r.bad }));
  }
  console.log('done');
  await b.close();
})();
