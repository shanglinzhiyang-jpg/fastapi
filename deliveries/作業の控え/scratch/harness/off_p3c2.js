// OFFSEASON 2.0 P3c-2：リーグ経済・CPU球団の方針。node off_p3c2.js <html> <md76.json> <out.json> [shotDir]
const { boot, days } = require('./lib'); const fs = require('fs');
async function load(file, json, seed) { const B = await boot(file, { seed }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(300); return B; }
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); };
(async () => {
  const [file, s76, , dir] = process.argv.slice(2); const j76 = fs.readFileSync(s76, 'utf8'); const t0 = Date.now();
  const B = await load(file, j76, 111); if (dir) await B.p.setViewportSize({ width: 390, height: 844 }); const y0 = await B.ev(`CUR_N.S.y`);
  for (let i = 0; i < 130; i++) { const s = await B.ev(`[CUR_N.S.y, ocpMd(CUR_N), CUR_N.S.done]`); if (s[0] > y0 && s[1] >= 31) break; await days(B.p, 1); }
  const sum = await B.ev(`(()=>{ const R=ecoStore(CUR_N).y['${y0}']; return R && { y:R.y, med:R.med, medAll:R.medAll, n:R.n, max:R.max, nTop:R.nTop, teams:Object.keys(R.teams).length, gap:R.gap, fa:R.fa, dr:R.dr, rank:R.rank&&Object.keys(R.rank).length, chg:R.chg }; })()`);
  rec('ECO-SUM', sum && sum.n > 500 && Object.values(sum.med).every(v => v > 0) && sum.teams === 12 && sum.rank === 12 && sum.max > sum.medAll && sum.nTop < sum.n * 0.05 ? 'PASS' : 'FAIL', sum);
  const plan = await B.ev(`(()=>{ const N=CUR_N,K=ecoStore(N),y=N.S.y,my=N.mgr.team; const P=Object.entries(K.plan).map(([t,p])=>[t,p.cur,p.y,(p.log[p.log.length-1]||{}).why]); const before=JSON.stringify(K.plan); for(const t of Object.keys(N.L.teams)) if(t!==my) ecoPlanDecide(N,t); return { y, my, n: P.filter(x=>x[2]===y).length, mine: !!K.plan[my], kinds:[...new Set(P.map(x=>x[1]))], same: JSON.stringify(K.plan)===before, P }; })()`);
  rec('ECO-PLAN', plan.n === 11 && !plan.mine && plan.same && plan.P.every(x => x[3]) ? 'PASS' : 'FAIL', plan);
  // 極端な切り替えを避ける（見通しの材料を差しかえて判定）
  const hy = await B.ev(`(()=>{ const N=CUR_N,K=ecoStore(N),my=N.mgr.team,ts=Object.keys(N.L.teams).filter(t=>t!==my),tid=ts[0]; const keep=ecoView; const run=(cur,rank)=>{ const strs={}; Object.keys(N.L.teams).forEach((t,i)=>strs[t]=90-i); const order=Object.keys(N.L.teams).filter(t=>t!==tid); order.splice(rank-1,0,tid); order.forEach((t,i)=>strs[t]=90-i); ecoView=(N2,t)=>({age:29,young:2,str:strs[t],prevRank:null}); K.plan[tid]={cur,y:N.S.y-1,log:[]}; const r=ecoPlanDecide(N,tid); ecoView=keep; return [cur,rank,r.cur,r.log[r.log.length-1].why]; };
    const a=run('contend',9), b=run('contend',11), c=run('rebuild',3), d=run('rebuild',2), e=run('trans',9); ecoView=keep; return { a,b,c,d,e }; })()`);
  rec('ECO-HYST', hy.a[2] === 'trans' && hy.b[2] === 'rebuild' && hy.c[2] === 'trans' && hy.d[2] === 'contend' && hy.e[2] === 'rebuild' ? 'PASS' : 'FAIL', hy);
  // 方針の使い道：シーズン序盤のCPU球団のトレードの判断（監督の球団は使わない）
  const md = await B.ev(`(()=>{ const N=CUR_N,K=ecoStore(N),my=N.mgr.team; const out=[]; for(const [t,P] of Object.entries(K.plan)) if(t!==my&&P.y===N.S.y) out.push([t,P.cur,tmTeamMode(N,t)]); return { done:N.S.done, N:N.S.N, out, mine: tmTeamMode(N,my) }; })()`);
  rec('ECO-MODE', md.done < md.N * 0.25 && md.out.every(x => (x[1] === 'contend' && x[2] === 'contend') || (x[1] === 'rebuild' && x[2] === 'rebuild') || (x[1] === 'trans' && x[2] === 'normal')) && md.mine === 'normal' ? 'PASS' : 'FAIL', md);
  const ui = await B.ev(`(()=>{ const it=tmHubItems({},window.__game,CUR_N).find(x=>x.lab==='リーグ経済'); const pg=it&&it.page(); return { item:!!it, secs: pg&&pg.blocks.filter(b=>b.t==='sec').map(b=>b.title) }; })()`);
  rec('ECO-UI', ui.item && ui.secs && ui.secs.length === 3 ? 'PASS' : 'FAIL', ui);
  if (dir) { await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const ev = window.__tmEval, N = ev('CUR_N'); sc.rich('リーグ経済', () => ev('ecoPage')(N), { sub: '年俸の市場・CPU球団の方針' }); }); await B.p.waitForTimeout(700); await B.p.screenshot({ path: `${dir}/econ.png` }); }
  rec('PAGE-ERR', B.errs.length === 0 ? 'PASS' : 'FAIL', B.errs.slice(0, 3));
  console.log('time', Math.round((Date.now() - t0) / 1000), 's'); process.exit(0);
})();
