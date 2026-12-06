// Overseas FA path. node off_p1c_ovs.js <html> <md100.json> <out.json>
const { boot, days } = require('./lib'); const fs = require('fs');
(async () => { const [file, st, out] = process.argv.slice(2); const B = await boot(file, { seed: 51 });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(st, 'utf8')); await B.p.waitForTimeout(300); await days(B.p, 1);
  const N0 = `(CUR_N||window.__game.state.npb)`;
  // 海外FAの資格がある評価の高いCPU球団の選手を2人選び、メジャー志向にする（1人は海外の提示を消して不成立の道も見る）
  const sel = await B.ev(`(()=>{ const N=CUR_N, y=N.S.y, my=N.mgr.team; const c=[]; for (const t in N.L.teams) { if (t===my) continue; for (const id of [...N.L.teams[t].bat,...N.L.teams[t].pit]) { const p=N.L.players[id]; if (!p||p.fr) continue; const s=offFaStatus(N,id,y); const nx=offCon(N,id).yrs[y+1]; if (s&&s.ovs&&!(nx&&nx.sal!=null&&!['推定','新規（推定）'].includes(nx.how))&&num(p.age)<=34) c.push([id,offScoreCache(N,id)||0,t]); } } c.sort((a,b)=>b[1]-a[1]); const ids=c.slice(0,2).map(x=>x[0]); window.__ovs=ids; offMlbWish=(N2,id2,y2)=>ids.includes(id2)?2:0; return { ids, names:ids.map(id=>tmName(N,id)), teams:c.slice(0,2).map(x=>x[2]) }; })()`);
  for (let i = 0; i < 40; i++) { const st2 = await B.ev(`offFaY(${N0},${N0}.S.y).st`); if (st2 === '交渉') break; await days(B.p, 1); }
  const mid = await B.ev(`(()=>{ const N=CUR_N, y=N.S.y, F=offFaY(N,y), P=offPostStore(N), ids=${JSON.stringify(sel.ids)}; const out=ids.map(id=>({ decl:F.decl[id]&&F.decl[id].kind, case:Object.values(P.cases).filter(c=>c.pid===id&&c.y===y).map(c=>[c.kind,c.st,c.end?tmDayLabel(c.end):null,c.offers.length]) })); const dom=offFaOffer(N,N.mgr.team,ids[0],2e8,1); const k2=Object.values(P.cases).find(c=>c.pid===ids[1]&&c.kind==='海外FA'); if (k2) k2.offers=[]; return { out, domestic:{ ok:dom.ok, why:dom.why } }; })()`);
  const end = await B.ev(`Math.max(...Object.values(offPostStore(${N0}).cases).filter(c=>c.kind==='海外FA').map(c=>c.end))`);
  for (let i = 0; i < 60; i++) { if (await B.ev(`tmNowDay(${N0})`) > end + 1) break; await days(B.p, 1); }
  const fin = await B.ev(`(()=>{ const N=CUR_N, y=N.S.y, F=offFaY(N,y), P=offPostStore(N), C=offCompCases(N), ids=${JSON.stringify(sel.ids)}; return ids.map(id=>{ const c=Object.values(P.cases).find(x=>x.pid===id&&x.kind==='海外FA'), p=N.L.players[id], cn=offCon(N,id,false); return { n:tmName(N,id), st:c&&c.st, res:F.res[id], team:p&&p.team, mlbY:p&&p.mlbY||null, fee:c&&c.fee||null, comp:Object.values(C).some(x=>x.pid===id), next:cn&&cn.yrs[y+1]||null, abroad:!!P.abroad[id] }; }); })()`);
  const a = fin[0], b = fin[1];
  const okA = a.st === '合意' ? (a.team === null && a.mlbY && a.res && a.res.how === '海外移籍' && !a.fee && !a.comp && a.abroad) : (a.st === '不成立' && a.res && a.res.how === '宣言残留' && a.team && !a.comp);
  const okB = b.st === '不成立' && b.res && b.res.how === '宣言残留' && b.team && b.next && b.next.how === 'FA残留' && !b.comp && !b.fee;
  const ok = mid.out.every(x => x.decl === '海外FA' && x.case.length && x.case[0][0] === '海外FA') && !mid.domestic.ok && okA && okB && B.errs.length === 0;
  const res = { status: ok ? 'PASS' : 'FAIL', sel, mid, fin, errs: B.errs.slice(0, 3) }; fs.writeFileSync(out, JSON.stringify(res, null, 1)); console.log(res.status, JSON.stringify(res).slice(0, 2500)); await B.b.close(); })();
