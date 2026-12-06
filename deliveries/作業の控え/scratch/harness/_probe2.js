const { boot, newMgrGame, days } = require('./lib');
(async () => { const B = await boot(process.argv[2], { seed: 171 }); await newMgrGame(B.p, { team: 'T', league: { T: 2004 } });
  await B.ev(`(()=>{ CUR_N.mgr.liveOff = true; return 1; })()`); await days(B.p, 8);
  const r = await B.ev(`(()=>{ const N=CUR_N,S=N.S,me=N.mgr.team,TG=tmSeason(N).games; const ks=Object.keys(TG); const mine=ks.filter(k=>TG[k].h===me||TG[k].a===me).slice(-2).map(k=>({k, p:TG[k].p, c:TG[k].c&&TG[k].c[me]?{sp:TG[k].c[me].sp, spWhy:TG[k].c[me].spWhy}:null})); 
    const lsp=S.lsp||{}; const ctx={ S, N, L:N.L, P:id=>N.L.players[id], md:S.lmd||S.curMd, home:'G', away:'D' }; let rot=null; try { rot=mgrRot(ctx,'G').slice(0,6).map(p=>({n:p.n, th:p.th, lsp:lsp[p.id], spv:Math.round(spvOf(p))})); } catch(e){ rot=String(e); }
    return { done:S.done, lmd:S.lmd, curMd:S.curMd, mine, rot, kmOn: kmOn(N), ykPick: S.ykPick, ykG: S.ykG, sty: mgrOf(N,'G').sty }; })()`);
  console.log(JSON.stringify(r.mine.map(x=>({k:x.k, psp:x.p&&x.p.sp, src:x.p&&x.p.src, c:x.c})))); process.exit(0); })();
