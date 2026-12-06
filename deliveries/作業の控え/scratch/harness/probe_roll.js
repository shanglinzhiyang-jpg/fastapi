// Year change vs the contract ledger. node probe_roll.js <html> <save.json> [seed]
const { boot, days } = require('./lib'); const fs = require('fs');
async function load(file, json, seed) { const B = await boot(file, { seed }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(300); return B; }
(async () => {
  const [file, save, seed] = process.argv.slice(2);
  const B = await load(file, fs.readFileSync(save, 'utf8'), seed || 7);
  const md = () => B.ev(`CUR_N.S.curMd`);
  let g = 0; while ((await md()) < 119 && g++ < 40) await days(B.p, 1);
  const pre = await B.ev(`(()=>{ const N=CUR_N,S=N.S,y=S.y,o=offConStore(N); const conf=[], leave=[], orphanBefore=[]; const fr={}, n={};
    for (const c of Object.values(o.con)) { const p=N.L.players[c.pid]; if(!p||!p.team) continue; const r=c.yrs[y+1]; if (r && ((r.sal!=null && !['推定','新規（推定）','不明'].includes(r.how)) || r.how==='調停中')) conf.push(c.pid); if (p.conLeave===y) leave.push([c.pid,p.team,p.fr?1:0,c.leave&&c.leave.why]); }
    for (const t in N.L.teams){ const T=N.L.teams[t]; const ids=[...T.bat,...T.pit,...(T.fb||[]),...(T.fp||[])].filter(i=>i!=='ME'); n[t]=ids.length; fr[t]=ids.filter(i=>N.L.players[i]&&N.L.players[i].fr).length; }
    return { y, md:S.curMd, conf:conf.length, confIds:conf, leave, n, fr, stayFlag:Object.values(N.L.players).filter(p=>p&&p.conStay===y).length }; })()`);
  const chk = await B.ev(`(()=>{ const N=CUR_N,S=N.S,y=S.y,o=offConStore(N); const T=N.L.teams[N.mgr.team]; return [...T.bat,...T.pit,...(T.fb||[]),...(T.fp||[])].filter(id=>N.L.players[id]&&N.L.players[id].fr).map(id=>{ const p=N.L.players[id], c=o.con[id]; return [id, p&&p.team, p&&p.retAnn, p&&p.conStay, p&&p.retStay, p&&p.relN, p&&p.fr?1:0, p&&p.age, c&&JSON.stringify(c.yrs[y+1]), (N.L.teams[p.team].fb||[]).includes(id)||(N.L.teams[p.team].fp||[]).includes(id)?'farm':'top']; }); })()`);
  console.log('CHK', JSON.stringify(chk));
  g = 0; while (g++ < 12) { await days(B.p, 1); const m = await md(); if (m >= 2 && m < 50) break; }
  const post = await B.ev(`(()=>{ const N=CUR_N,S=N.S; const conf=${JSON.stringify(pre.confIds)}, leave=${JSON.stringify(pre.leave.map(x=>x[0]))}; const n={}, fr={};
    for (const t in N.L.teams){ const T=N.L.teams[t]; const ids=[...T.bat,...T.pit,...(T.fb||[]),...(T.fp||[])].filter(i=>i!=='ME'); n[t]=ids.length; fr[t]=ids.filter(i=>N.L.players[i]&&N.L.players[i].fr).length; }
    const lost = conf.filter(id=>{ const p=N.L.players[id]; return !p || !p.team; }).map(id=>[id, N.L.players[id]?'所属なし':'削除']);
    const stayed = leave.filter(id=>{ const p=N.L.players[id]; return p && p.team; });
    return { y:S.y, md:S.curMd, tFr:[...N.L.teams[N.mgr.team].bat,...N.L.teams[N.mgr.team].pit,...(N.L.teams[N.mgr.team].fb||[]),...(N.L.teams[N.mgr.team].fp||[])].filter(id=>N.L.players[id]&&N.L.players[id].fr), lost, stayed, n, fr, audit: typeof offAudit==='function' ? (offAudit(N).err||offAudit(N).issues||[]).length : null }; })()`);
  console.log(JSON.stringify({ seed, pre: { ...pre, confIds: undefined, leave: pre.leave.length, leaveFr: pre.leave.filter(x => x[2]).length, leaveSample: pre.leave.slice(0, 4) }, post }));
  process.exit(0);
})();
