// Two seasons: regular season → postseason → off-season → 15 games of the next season.
// node season2_run.js <html> <outJson> [team] [leagueJSON]
const { boot, newMgrGame } = require('./lib');
const fs = require('fs');
(async () => {
  const [file, outJson, team = 'G', lg = '{}', extra = '1'] = process.argv.slice(2); const EX = +extra;
  const { b, p, errs, ev } = await boot(file);
  await newMgrGame(p, { team, league: JSON.parse(lg) });
  await ev(`(()=>{ const N=CUR_N,K=N.mgr; K.ord.dh = kmAutoOrder(N, K.team, true); K.ord.nodh = kmAutoOrder(N, K.team, false); kmSetRotation(N, kmRotation(N)); K.cl = kmCloser(N); K.su = kmSetups(N).slice(0,2); return 1; })()`);
  const R = { snaps: [] }; let y0 = null, post = null, guard = 0, last = '';
  for (;;) {
    const st = await ev(`(()=>{ const N=CUR_N||window.__game.state.npb, S=N&&N.S; if(!S) return {y:null}; return { y:S.y, done:S.done, N:S.N, post:!!S.post, J:S.champ&&S.champ.J||null, stage: typeof tmPostStage==='function'?tmPostStage(S).st:null }; })()`);
    if (st.y && y0 == null) y0 = st.y;
    if (st.y === y0 && st.J && !post) {
      post = await ev(`(()=>{ const N=CUR_N,S=N.S,Z=S.tm||{}, G=Object.values(Z.games||{}); const kinds={}; for(const g of G) kinds[g.k]=(kinds[g.k]||0)+1;
        const pp = S.pps||{}, pb=S.pbs||{}; let ppN=0; for(const k in pp) ppN+=Object.keys(pp[k]).length;
        const champ=S.champ; const P=S.post||{}; const cs=(P.csf||{}), js=(P.js||{});
        // regular stats untouched by postseason: sum of regular-season pitcher G equals regular games recorded
        const a = typeof tmAuditSeason==='function'?tmAuditSeason(N):null;
        const loadPost = Object.values(Z.load||{}).filter(L=>(L.h||[]).some(h=>G.some(g=>g.k!=='R'&&g.d===h[0]))).length;
        return { kinds, postStages: (Z.post||[]).map(x=>x.st), champ, ppPlayers: ppN, auditOk: a?a.ok:null, auditErr: a?a.err.slice(0,3):null, final: typeof tmStandFinal==='function'?tmStandFinal(S):null, loadPost, csf: JSON.stringify(cs).slice(0,300), js: JSON.stringify(js).slice(0,300) }; })()`);
    }
    if (st.y && st.y >= y0 + EX && st.done >= 15) break;
    await p.evaluate(() => { const G = window.__game; for (let i = 0; i < 5; i++) { const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; G.soloNextDay(); G.morningNotes = []; } });
    const key = JSON.stringify(st); if (key === last && ++guard > 80) { R.stalled = st; break; } if (key !== last) guard = 0; last = key;
  }
  R.post = post;
  R.next = await ev(`(()=>{ const N=CUR_N,S=N.S,K=N.mgr,T=N.L.teams[K.team], Z=N.tm||{};
    const legal = (()=>{ const L=(S.tm&&S.tm.order||[]).map(id=>S.tm.games[id]).filter(G=>G&&(G.h===K.team||G.a===K.team)); return L.map(G=>{ const c=G.c&&G.c[K.team]; if(!c) return 'noconf'; const need={C:1,'1B':1,'2B':1,'3B':1,SS:1,OF:3}; const have={}; for(const [id,ps] of c.l) have[ps]=(have[ps]||0)+1; const ok=Object.entries(need).every(([k,n])=>(have[k]||0)===n); return ok?'ok':'bad'; }); })();
    return { y:S.y, done:S.done, hist:(Z.hist||[]).map(h=>({y:h.y,w:h.w,l:h.l,rank:h.rank,goal:h.goal,met:h.met})), plan: Z.plan?{kind:Z.plan.kind, years:Z.plan.years.map(x=>x.y+':'+x.goal), hist:Z.plan.hist}:null, tmY: S.tm&&S.tm.y, games: S.tm?S.tm.order.length:0, legal, ord: K.ord && {dh:(K.ord.dh||[]).length, nodh:(K.ord.nodh||[]).length}, rot:(K.rot||[]).length, fr: FR_MAX, audit: typeof tmAuditSeason==='function'?tmAuditSeason(N).ok:null, apt: Object.values(S.tm&&S.tm.apt||{}).sort((a,b)=>b.n-a.n).slice(0,3), dna: (typeof fdnaCfg==='function') ? Object.entries(fdnaCfg(N).teams).map(([s,t])=>[s, t.fid, (t.hist||[]).map(h=>[h.y,h.rank,h.why.join('・'),JSON.stringify(h.drift)])]) : null, plan: Z.plan && {kind: Z.plan.kind, dnaWhy: Z.plan.dnaWhy} }; })()`);
  R.pageErrors = errs.slice(0, 10);
  fs.writeFileSync(outJson, JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R, null, 1).slice(0, 5000));
  await b.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
