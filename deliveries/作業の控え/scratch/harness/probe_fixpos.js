// ilFixPos: an order with an outfielder at 1B is repaired by swapping positions only. node probe_fixpos.js <html>
const { boot, newMgrGame, days } = require('./lib');
(async () => { const B = await boot(process.argv[2], { seed: 4 }); await newMgrGame(B.p, { team: 'T', league: { T: 1987 } }); await days(B.p, 1);
  const r = await B.ev(`(()=>{ const N=CUR_N; const o=kmAutoOrder(N,N.mgr.team,true); const i1=o.findIndex(q=>q.pos==='1B'), io=o.findIndex(q=>q.pos==='OF'); const bad=o.map(q=>({...q})); const t=bad[i1].pos; bad[i1].pos=bad[io].pos; bad[io].pos=t; const f=ilFixPos(N,bad); const v=x=>x.every(q=>q.pos==='DH'||q.pos==='P'||tmCanPlay(N.L.players[q.id],q.pos)>=1); return { before:v(bad), after:f&&v(f), sameOrder:f&&f.every((q,i)=>q.id===bad[i].id), samePositions:f&&f.map(q=>q.pos).sort().join()===bad.map(q=>q.pos).sort().join(), fixed:f&&f.map(q=>tmName(N,q.id)+q.pos) }; })()`);
  console.log(JSON.stringify(r)); process.exit(0); })();
