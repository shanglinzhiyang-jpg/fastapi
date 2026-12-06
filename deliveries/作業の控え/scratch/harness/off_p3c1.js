// OFFSEASON 2.0 P3c-1：球団経営（入場者数・収入・スポンサー・経営会議）。node off_p3c1.js <html> <md76.json> <out.json> [shotDir]
const { boot, days } = require('./lib'); const fs = require('fs');
async function load(file, json, seed) { const B = await boot(file, { seed }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(300); return B; }
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); };
(async () => {
  const [file, s76, , dir] = process.argv.slice(2); const j76 = fs.readFileSync(s76, 'utf8'); const t0 = Date.now();
  const B = await load(file, j76, 101); if (dir) await B.p.setViewportSize({ width: 390, height: 844 }); await days(B.p, 1);
  // スポンサーの条件：1つは必ず達成（観客動員0人以上）、1つは必ず未達（観客動員10億人）
  const sp0 = await B.ev(`(()=>{ const N=CUR_N,my=N.mgr.team,y=N.S.y; const L=bizSponsors(N,y,my); const main=L.find(c=>c.k==='main'), park=L.find(c=>c.k==='park'); main.cond={k:'att',t:'試験：観客動員0人以上',need:0,bonus:main.cond.bonus}; park.cond={k:'att',t:'試験：観客動員10億人以上',need:1e9,bonus:park.cond.bonus}; const r=bizSetPlan(N,'long'); return { my, y, sp: L.map(c=>({id:c.id,n:c.n,amt:c.amt,cond:c.cond,paidY:c.paidY})), plan: r, money: N.mgr.money }; })()`);
  const y0 = sp0.y;
  for (let i = 0; i < 90; i++) { const s = await B.ev(`[CUR_N.S.y, ocpMd(CUR_N)]`); if (s[0] > y0 && s[1] >= 7) break; await days(B.p, 1); }
  // 収容人数を超えない（12球団の主催試合）
  const cap = await B.ev(`(()=>{ const N=CUR_N,Y=bizY(N,${y0}); let g=0,over=0,full=0,bad=0; const rows=[]; for(const [t,T] of Object.entries(Y)){ g+=T.g; over+=T.over; full+=T.full; const sum=T.seats.season+T.seats.inf+T.seats.out+T.seats.free; if(sum!==T.att) bad++; rows.push([t,T.g,T.cap,T.max,T.min,T.full,Math.round(T.att/Math.max(1,T.g))]); } return { games:g, over, full, seatMismatch: bad, rows, audit: bizAudit(N) }; })()`);
  rec('T096-CAP', cap.games > 100 && cap.over === 0 && cap.rows.every(r => r[3] <= r[2]) && cap.seatMismatch === 0 && cap.full > 0 && !cap.audit.length ? 'PASS' : 'FAIL', cap);
  // スポンサー：保証額は受け取る。成果報酬は達成だけ現金（未達は受け取らない）
  const sp = await B.ev(`(()=>{ const N=CUR_N,my='${sp0.my}',y=${y0},K=bizStore(N),L=(K.sp[my]||[]).filter(c=>c.y0<=y&&c.y1>=y),F=offFin(N,my); const recv=Object.keys(F.recv); const got=id=>F.recv[id]?!!F.recv[id].got:false;
    return L.map(c=>({ k:c.k, n:c.n, amt:c.amt, cond:c.cond&&c.cond.t, res:c.res&&c.res[y], g1: got(c.id+':'+y+':g1'), g2: got(c.id+':'+y+':g2'), bonusRecv: recv.includes(c.id+':'+y+':bonus'), bonusGot: got(c.id+':'+y+':bonus'), paidY: c.paidY&&c.paidY[y] })); })()`);
  const main = sp.find(c => c.k === 'main'), park = sp.find(c => c.k === 'park');
  rec('T096-SPONSOR', main && park && main.g1 && main.g2 && park.g1 && park.g2 && main.res && main.res.met && main.bonusGot && park.res && !park.res.met && park.res.paid === 0 && !park.bonusRecv ? 'PASS' : 'FAIL', { set: sp0.sp.map(c => [c.n, c.cond && c.cond.t]), result: sp });
  // 収入の区分・収支
  const fin = await B.ev(`(()=>{ const F=bizFin(CUR_N,${y0},'${sp0.my}'); return F; })()`);
  rec('BIZ-FIN', Object.values(fin.inc).every(v => v > 0) && fin.exp.pay > 0 && Number.isFinite(fin.profit) ? 'PASS' : 'FAIL', fin);
  // 年度の切り替え：前年の収支と配分で補強資金を1回だけ調整（±20%まで）。長期の投資はキャンプの伸び ×1.05
  const adj = await B.ev(`(()=>{ const N=CUR_N,K=bizStore(N),y=N.S.y,A=K.adj[String(y)]; const m=N.mgr.money; bizRollAdj(N); bizRollAdj(N); return { y, A, again: N.mgr.money===m, trainK: bizTrainK(N,N.mgr.team), cpuK: bizTrainK(N,Object.keys(N.L.teams).find(t=>t!==N.mgr.team)), base: KM_BUDGET[N.mgr.team] }; })()`);
  rec('BIZ-ADJ', adj.A && Math.abs(adj.A.rate) <= 0.2 && adj.A.after - adj.A.before === adj.A.delta && adj.A.plan === 'long' && adj.again && adj.trainK === 1.05 && adj.cpuK === 1 ? 'PASS' : 'FAIL', adj);
  // 画面
  const ui = await B.p.evaluate(async () => { const ev = window.__tmEval, N = ev('CUR_N'); const it = ev('tmHubItems')({}, window.__game, N).find(x => x.lab === '経営会議'); const pg = it && it.page(); const log = []; let i = 0; const picks = [1, -1];
    const sc = { async pick(t, o) { log.push([t, o.length]); return picks[i++]; }, async info(t, l) { log.push(['info', String(l).slice(0, 60)]); }, say() { } }; let err = null; try { await ev('bizFlow')(sc, N); } catch (e) { err = String(e).slice(0, 200); } return { item: !!it, secs: pg && pg.blocks.filter(b => b.t === 'sec').map(b => b.title), log, err }; });
  rec('BIZ-UI', ui.item && ui.secs && ui.secs.length === 4 && !ui.err ? 'PASS' : 'FAIL', ui);
  if (dir) { const B2 = await load(file, j76, 102); await B2.p.setViewportSize({ width: 390, height: 844 }); for (let i = 0; i < 6; i++) await days(B2.p, 1); await B2.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const ev = window.__tmEval, N = ev('CUR_N'); sc.rich('経営会議', () => ev('bizPage')(N), { sub: '観客動員・収支・スポンサー' }); }); await B2.p.waitForTimeout(700); await B2.p.screenshot({ path: `${dir}/biz.png` }); }
  rec('PAGE-ERR', B.errs.length === 0 ? 'PASS' : 'FAIL', B.errs.slice(0, 3));
  console.log('time', Math.round((Date.now() - t0) / 1000), 's'); process.exit(0);
})();
