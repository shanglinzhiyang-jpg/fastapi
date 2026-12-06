// INTERLEAGUE 1.0 P2 tests. node il_p2.js <html> <out.json>
const { boot, newMgrGame, days } = require('./lib');
const fs = require('fs');
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 800)); fs.writeFileSync(process.argv[3], JSON.stringify(R, null, 1)); };
(async () => {
  const [file, out] = process.argv.slice(2);
  const B = await boot(file); await newMgrGame(B.p, { team: 'T', league: { T: 1987 } });
  await B.ev(`(()=>{ const N=CUR_N||window.__game.state.npb; Object.assign(ilCfg(N), { mode:'18', total:'keep' }); return 1; })()`);
  await days(B.p, 1);
  await B.ev(`(()=>{ const N=CUR_N,K=N.mgr; K.ord.dh=kmAutoOrder(N,K.team,true); K.ord.nodh=kmAutoOrder(N,K.team,false); kmSetRotation(N,kmRotation(N)); return 1; })()`);
  // ---- T08 (unit): titles, ties, qualification, record filters ----
  const t08 = await B.ev(`(()=>{ const N=CUR_N,S=N.S,keep=JSON.stringify(S.tm.il||null), I=num(S.I), q=ilQual(I);
      const bat=Object.values(N.L.players).filter(p=>p.team&&p.pos!=='P').slice(0,6).map(p=>p.id), pit=Object.values(N.L.players).filter(p=>p.team&&p.pos==='P').slice(0,4).map(p=>p.id);
      const B={}; B[bat[0]]=[q.pa,50,20,0,3,10,0,5,0,18]; B[bat[1]]=[q.pa,50,20,0,3,12,0,4,0,18]; B[bat[2]]=[q.pa-1,40,30,0,1,1,0,0,0,18]; B[bat[3]]=[q.pa,60,15,0,2,12,0,3,0,18];
      const Pp={}; Pp[pit[0]]=[4,4,q.outs,20,6,6,5,20,1,400,2]; Pp[pit[1]]=[4,4,q.outs*2,40,12,12,6,30,2,800,2]; Pp[pit[2]]=[6,0,q.outs-3,1,0,0,1,10,0,90,1];
      S.tm.il={ g:{}, t:{}, b:B, p:Pp, h2h:{}, c35:{}, bx:{}, px:{}, gq:{} };
      const aw=ilAwards(N,S), get=k=>(aw.list.find(a=>a.k===k)||{ids:[]}).ids;
      S.tm.il=JSON.parse(keep);
      // record filters
      const H=tmLeague(N), saveRec=H.ilRec; H.ilRec=[ {y:2001,I:18,teams:[],bat:{hr:[['A','T',20,'x1']]},pit:{}}, {y:2002,I:24,teams:[],bat:{hr:[['B','G',25,'x2']]},pit:{}}, {y:2003,I:36,teams:[],bat:{hr:[['C','D',30,'x3']]},pit:{}}, {y:2004,I:30,teams:[],bat:{hr:[['D','C',22,'x4']]},pit:{}} ];
      const f=k=>ilRecords(N,k).cat('bat','hr',false).map(e=>e.n+':'+e.I);
      const filt={ all:f('all'), s18:f('18'), s24:f('24'), s36:f('36'), other:f('other') }; H.ilRec=saveRec;
      return { q, avg:get('avg'), hr:get('hr'), rbi:get('rbi'), era:get('era'), w:get('w'), expect:{ avg:[bat[0],bat[1]].sort(), hr:[bat[0],bat[1]].sort(), rbi:[bat[1],bat[3]].sort(), era:[pit[0],pit[1]].sort(), w:[pit[0],pit[1]].sort(), notQual:bat[2], eraNotQual:pit[2] }, filt }; })()`);
  const eq = (a, b) => JSON.stringify(a.slice().sort()) === JSON.stringify(b);
  const okT08 = eq(t08.avg, t08.expect.avg) && !t08.avg.includes(t08.expect.notQual) && eq(t08.hr, t08.expect.hr) && eq(t08.rbi, t08.expect.rbi) && eq(t08.era, t08.expect.era) && !t08.era.includes(t08.expect.eraNotQual) && eq(t08.w, t08.expect.w)
    && t08.filt.all.length === 4 && JSON.stringify(t08.filt.s18) === '["A:18"]' && JSON.stringify(t08.filt.s24) === '["B:24"]' && JSON.stringify(t08.filt.s36) === '["C:36"]' && JSON.stringify(t08.filt.other) === '["D:30"]';
  rec('T08', okT08 ? 'PASS' : 'FAIL', t08);
  // ---- through the interleague; save & reload in the middle and right after the final; count events / awards / news ----
  const Rg = await B.ev(`ilRange(CUR_N.S)`);
  while ((await B.ev(`CUR_N.S.done`)) < Rg.iS + 9) await days(B.p, 2);
  const cnt = `(()=>{ const N=CUR_N||window.__game.state.npb,S=N.S,X=ilZ(S)||{}; const news=(S.news||[]).filter(n=>/交流戦首位打者|交流戦本塁打王|交流戦最多勝/.test(n.t)).length; return { done:S.done, ev:Object.keys(X.ev||{}).sort(), evlog:(X.evlog||[]).length, aw:X.aw?X.aw.list.length:0, rec:(tmLeague(N).ilRec||[]).filter(r=>r.y===S.y).length, news, hist:(tmLeague(N).ilHist||[]).filter(h=>h.y===S.y).length, nlen:(S.news||[]).length }; })()`;
  const mid0 = await B.ev(cnt), json1 = await B.p.evaluate(() => JSON.stringify(window.__game.state));
  const B2 = await boot(file); await B2.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json1); await B2.p.waitForTimeout(300);
  const mid1 = await B2.ev(cnt);
  while ((await B2.ev(`(CUR_N||window.__game.state.npb).S.done`)) < Rg.iE + 4) await days(B2.p, 2);
  const fin0 = await B2.ev(cnt), json2 = await B2.p.evaluate(() => JSON.stringify(window.__game.state));
  const B3 = await boot(file); await B3.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json2); await B3.p.waitForTimeout(300);
  const fin1 = await B3.ev(cnt); await days(B3.p, 8); const fin2 = await B3.ev(cnt);
  const same = (a, b) => JSON.stringify({ ...a, done: 0 }) === JSON.stringify({ ...b, done: 0 });
  rec('T09', same(mid0, mid1) && same(fin0, fin1) && JSON.stringify(fin1.ev) === JSON.stringify(fin2.ev) && fin2.evlog === fin1.evlog && fin2.aw === fin1.aw && fin2.rec === 1 && (fin2.news === fin1.news || (fin2.news < fin1.news && fin2.nlen >= 60)) /* 今季のニュースは最新60件まで。満杯で古いものが押し出されたときだけ減ってよい（二重にふえないことを見る） */ && fin1.hist === 1 && B2.errs.length === 0 && B3.errs.length === 0 ? 'PASS' : 'FAIL', { mid0, mid1, fin0, fin1, fin2, errs2: B2.errs.slice(0, 5), errs3: B3.errs.slice(0, 5) });
  const real = await B3.ev(`(()=>{ const N=CUR_N,S=N.S,X=ilZ(S); const H=tmLeague(N); const r=(H.ilRec||[]).find(z=>z.y===S.y); return { events:Object.keys(X.ev||{}), cards:Object.keys(X.ev||{}).filter(k=>k.startsWith('card:')).length, awards:(X.aw?X.aw.list:[]).map(a=>a.lab+'：'+(a.ids.length?a.ids.map(id=>tmName(N,id)).join('・'):a.team?TEAM[a.team].short:'')+'（'+a.txt.join('/')+'）'), rec:r?{ I:r.I, champ:r.champ, hr:r.bat.hr.slice(0,2), w:r.pit.w.slice(0,2), teams:r.teams.length }:null, traits:TEAMS.map(t=>[t.id, ilTraits(N,t.id)]).filter(x=>x[1].length), page:richLines(ilRecordPage(N)).length, inter:S.p2&&S.p2.inter?{ champ:S.p2.inter.champ, mvp:S.p2.inter.mvp&&S.p2.inter.mvp[1] }:null, standingsChamp: ilStandings(N,S)[0].id }; })()`);
  rec('IL-P2-REAL', real.events.includes('meet7') && real.events.includes('rally') && real.events.includes('mid') && real.events.includes('final') && real.events.includes('post') && real.cards === 6 && real.awards.length >= 5 && real.rec && real.rec.teams === 12 && real.inter && real.inter.champ === real.standingsChamp ? 'PASS' : 'FAIL', real);
  R.pageErrors = [...B.errs, ...B2.errs, ...B3.errs].slice(0, 5);
  await B.b.close(); await B2.b.close(); await B3.b.close();
  fs.writeFileSync(out, JSON.stringify(R, null, 1));
})().catch(e => { console.error('FAIL', e); R.crash = String(e.stack || e); fs.writeFileSync(process.argv[3], JSON.stringify(R, null, 1)); process.exit(1); });
