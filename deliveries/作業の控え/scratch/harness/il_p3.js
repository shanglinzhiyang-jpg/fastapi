// INTERLEAGUE 1.0 P3 tests. node il_p3.js <html> <out.json>
const { boot, newMgrGame, days } = require('./lib');
const fs = require('fs');
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 800)); fs.writeFileSync(process.argv[3], JSON.stringify(R, null, 1)); };
(async () => {
  const [file, out] = process.argv.slice(2);
  const B = await boot(file); await newMgrGame(B.p, { team: 'T', league: { T: 1987 } });
  await B.ev(`(()=>{ const N=CUR_N||window.__game.state.npb; Object.assign(ilCfg(N), { mode:'18', total:'keep' }); return 1; })()`);
  await days(B.p, 1);
  // ---- abilities (unit): assessment needs >=2 tournaments and enough PA; effect only in interleague games; off switch ----
  const ab = await B.ev(`(()=>{ const N=CUR_N,S=N.S,H=tmLeague(N); const keep=JSON.stringify(H.ilSp||null);
      const bats=N.L.teams.G.bat.map(id=>N.L.players[id]).filter(p=>p&&p.pos!=='P').slice(0,3), b=bats[0], b2=bats[1], b3=bats[2];
      for (const q of [b,b2,b3]) { S.bs[q.id]=S.bs[q.id]||newB(); const a=S.bs[q.id]; a[B.PA]=300; a[B.AB]=270; a[B.H]=70; a[B.BB]=25; a[B.HR]=8; a[B.D]=12; a[B.T]=1; }
      H.ilSp={}; H.ilSp[b.id]={ y:[2001,2002,2003], all:[150,130,50,15,90] }; H.ilSp[b2.id]={ y:[2002], all:[150,130,50,15,90] }; H.ilSp[b3.id]={ y:[2001,2002], all:[30,26,10,3,18] };
      H.ilAbCache=null;
      const k1=ilAbilOf(N,b.id), k2=ilAbilOf(N,b2.id), k3=ilAbilOf(N,b3.id);
      const fake=(h,a)=>({ N, kind:'R', p5:{ day:false, fA:0, mH:0, mA:0, h, a } });
      const Bt={ T:{ id:'G', pos:{} } }, F={ T:{ id:'H' } }, pit=N.L.teams.H.pit.map(id=>N.L.players[id])[0];
      H.ilAbCache=null; const onIL=p5Adj(b,pit,fake('G','H'),Bt,F), onLG=p5Adj(b,pit,fake('G','T'),Bt,{T:{id:'T'}}); ilCfg(N).abil=0; H.ilAbCache=null; const offIL=p5Adj(b,pit,fake('G','H'),Bt,F); ilCfg(N).abil=1;
      H.ilSp=JSON.parse(keep); H.ilAbCache=null;
      return { man3years:k1, oneYear:k2, smallSample:k3, effect:{ interleague:onIL, league:onLG, off:offIL } }; })()`);
  rec('IL-ABIL', ab.man3years === 'man' && ab.oneYear === null && ab.smallSample === null && ab.effect.interleague && Math.abs(ab.effect.interleague.c - 0.5) < 1e-9 && (!ab.effect.league || ab.effect.league.c === 0) && (!ab.effect.off || ab.effect.off.c === 0) ? 'PASS' : 'FAIL', ab);
  // ---- through the interleague: news from real records, no duplicates after reload, aftermath bounded ----
  const Rg = await B.ev(`ilRange(CUR_N.S)`);
  const trust0 = await B.ev(`CUR_N.mgr.trust`);
  while ((await B.ev(`CUR_N.S.done`)) < Rg.iE + 3) await days(B.p, 2);
  const news = await B.ev(`(()=>{ const N=CUR_N,S=N.S,X=ilZ(S); const L=Object.entries(X.news||{}); const sm=(X.news||{}).summary; const furu=L.filter(([k])=>k.startsWith('furu:')).map(([k,v])=>{ const [,pid,o]=k.split(':'); const p=tmP(N,pid); return { t:v.t, ok: !!p && (p.hx||[]).some(h=>String(h[1]).includes(TEAM[o].short)) }; });
      return { keys:L.map(([k])=>k.replace(/:.*$/,'')).reduce((o,k)=>(o[k]=(o[k]||0)+1,o),{}), summaryOk: !!sm && sm.t.includes(TEAM[X.fin.champ].short), furu, after:X.after, newsPushed:(S.news||[]).filter(n=>/交流戦/.test(n.t)).length, dup:(()=>{ const t=(S.news||[]).map(n=>n.t); return t.length-new Set(t).size; })() }; })()`);
  const trust1 = await B.ev(`CUR_N.mgr.trust`);
  const json = await B.p.evaluate(() => JSON.stringify(window.__game.state));
  const B2 = await boot(file); await B2.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B2.p.waitForTimeout(300);
  const n0 = await B2.ev(`Object.keys(ilZ((CUR_N||window.__game.state.npb).S).news||{}).length`); await days(B2.p, 6); const n1 = await B2.ev(`(()=>{ const S=CUR_N.S, X=ilZ(S); const t=(S.news||[]).map(n=>n.t); return { n:Object.keys(X.news||{}).length, after:JSON.stringify(X.after), dup:t.length-new Set(t).size }; })()`);
  const okNews = news.keys.pre === 1 && news.keys.summary === 1 && news.summaryOk && news.furu.every(f => f.ok) && news.after && (news.after.trust == null || (Math.abs(news.after.trust) <= 3 && news.after.trustBA[1] - news.after.trustBA[0] === news.after.trust)) && n1.dup === 0 && n1.n >= n0 && n1.after === JSON.stringify(news.after) && news.dup === 0;
  rec('IL-NEWS', okNews ? 'PASS' : 'FAIL', { ...news, trust: [trust0, trust1], reload: { before: n0, after: n1.n } });
  const pg = await B2.ev(`(()=>{ const N=CUR_N; const pg=ilPage(N); return { tabs:pg.tabs.map(t=>t.label), lines:richLines(pg).length }; })()`);
  rec('IL-P3-PAGE', pg.tabs.includes('ニュース') && pg.tabs.includes('特殊能力・影響') && pg.lines > 60 ? 'PASS' : 'FAIL', pg);
  R.pageErrors = [...B.errs, ...B2.errs].slice(0, 5);
  await B.b.close(); await B2.b.close();
  fs.writeFileSync(out, JSON.stringify(R, null, 1));
})().catch(e => { console.error('FAIL', e); R.crash = String(e.stack || e); fs.writeFileSync(process.argv[3], JSON.stringify(R, null, 1)); process.exit(1); });
