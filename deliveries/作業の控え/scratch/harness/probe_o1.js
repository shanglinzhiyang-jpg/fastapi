const { boot, days } = require('./lib'); const fs = require('fs');
(async () => {
  const [file, st] = process.argv.slice(2); const B = await boot(file, { seed: 11 });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(st, 'utf8')); await B.p.waitForTimeout(300);
  for (let i = 0; i < 12; i++) { const s = await B.ev(`(CUR_N||window.__game.state.npb).S.curMd`); if (s >= 111) break; await days(B.p, 2); }
  const r = await B.ev(`(()=>{ const N=CUR_N, S=N.S, o=offConStore(N), L=offRenList(N); const t0=Date.now(); const ex=L.filter(r=>r.A.role==="sp"||r.A.role==="rp").slice(0,14).map(r=>({ n:tmName(N,r.pid), role:r.A.role, sub:r.A.sub, S0:r.A.S0, sc:r.A.score, cur:r.A.cur, raw:r.A.raw, M:r.A.M&&r.A.M.med, Mh:r.A.M&&r.A.M.how, offer:r.A.offer, lim:r.A.lim, wish:r.W&&r.W.wish, acc:r.W&&r.W.acc, type:r.W&&r.W.type, rs:r.A.reasons.join('/'), ax:r.A.axes.map(x=>x.k+':'+(x.ok?x.qa:'-')+'/'+x.w2).join(' ') }));
    let cpu=0, how={}; for (const c of Object.values(o.con)) { const x=c.yrs[S.y+1]; if (x) { how[x.how]=(how[x.how]||0)+1; } }
    return { md:S.curMd, y:S.y, n:L.length, cons:Object.keys(o.con).length, how, ex, F:o.p1, audit:offAudit(N), page: richLines(offPage(N)).filter(s=>/NaN|undefined/.test(s)).slice(0,5) }; })()`);
  console.log(JSON.stringify(r, null, 1).slice(0, 9000)); console.log('errs', B.errs.slice(0, 5)); await B.b.close();
})().catch(e => { console.error(e); process.exit(1); });
