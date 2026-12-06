// OFFSEASON 2.0 P2d（外国人市場）tests. node off_p2d.js <html> <md100.json> <md76.json> <out.json> [shotDir]
const { boot, days } = require('./lib'); const fs = require('fs');
async function load(file, json, seed) { const B = await boot(file, { seed }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(300); return B; }
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(process.argv[5], JSON.stringify(R, null, 1)); };
const mdOf = B => B.ev(`CUR_N.S.curMd`);
async function toMd(B, m) { for (let i = 0; i < 60; i++) { const x = await mdOf(B); if (x >= m && x < 120) return x; await days(B.p, 1); } return mdOf(B); }
(async () => {
  const [file, s100, s76, , dir] = process.argv.slice(2); const j100 = fs.readFileSync(s100, 'utf8'), j76 = fs.readFileSync(s76, 'utf8'); const t0 = Date.now();
  const B = await load(file, j100, 51); if (dir) await B.p.setViewportSize({ width: 390, height: 844 }); await days(B.p, 1);
  // ---- T080：年俸が未提示の候補（NaNを出さない・契約できない）→ 問い合わせ → 契約 ----
  const a0 = await B.ev(`(()=>{ const N=CUR_N,K=N.mgr; K.money=Math.max(num(K.money),60e8); const C=kmFrCands(N); const h=C.find(c=>c.fm&&c.fm.st==='FA'&&!c.fm.asked); const ct=C.find(c=>c.fm&&c.fm.st==='契約中'); const tab=offFmTab(N), txt=JSON.stringify(tab); const row=tab.blocks.find(b=>b.t==='table').rows[C.indexOf(h)];
    const r1=kmFrSign(N,C.indexOf(h)); const r2=kmFrSign(N,C.indexOf(ct)); const q=offFmAsk(N,h.id); const q2=offFmAsk(N,ct.id); const menuCost=tmCostTxt(h); return { hidden:{ id:h.id, n:h.n, cost:h.cost, row:row&&row.c, menuCost }, nan:/NaN/.test(txt), signHidden:r1, contract:{ id:ct.id, n:ct.n, avail:ct.fm.avail, sign:r2 }, ask:q, ask2:q2 }; })()`);
  for (let i = 0; i < 6; i++) await days(B.p, 1);
  const a1 = await B.ev(`(()=>{ const N=CUR_N,K=N.mgr,my=K.team; const C=kmFrCands(N); const h=C.find(c=>c.id==='${a0.hidden.id}'); if(!h) return { gone:true, cpu:offFm(N).cpu.slice(-3) }; const cost=tmFrCost(h), m0=num(K.money); const r=kmFrSign(N,C.indexOf(h)); const p=N.L.players['${a0.hidden.id}']; return { asked:h.fm.asked, cost, intCost:Number.isInteger(cost), sign:r, team:p&&p.team, inFarm:!!p&&[...N.L.teams[my].fb,...N.L.teams[my].fp].includes(p.id), paid:m0-num(K.money), ad:offFm(N).ad['${a0.hidden.id}']||null }; })()`);
  rec('T080', !a0.nan && a0.hidden.cost == null && a0.hidden.row && a0.hidden.row[4] === '未提示' && a0.hidden.menuCost === '未提示' && /未提示/.test(a0.signHidden || '') && /契約中/.test(a0.contract.sign || '') && (a1.gone || (a1.asked && a1.intCost && !a1.sign && a1.team === 'T' && a1.inFarm && a1.paid === a1.cost && a1.ad)) ? 'PASS' : 'FAIL', { before: a0, afterAnswer: a1 });
  // ---- 契約中の候補：契約が切れたあとに問い合わせ済みなら契約できる ----
  await toMd(B, Math.max(a0.contract.avail, 108));
  const ct = await B.ev(`(()=>{ const N=CUR_N,K=N.mgr; const C=kmFrCands(N); const c=C.find(c=>c.id==='${a0.contract.id}'); if(!c) return { gone:true, by:offFm(N).cpu.find(x=>x.id==='${a0.contract.id}')||null }; const T=N.L.teams[K.team]; const fr=[...T.bat,...T.pit,...(T.fb||[]),...(T.fp||[])].map(id=>N.L.players[id]).filter(q=>q&&q.fr); let freed=null; if (fr.length>=TM_FR_HOLD) { const w=fr.filter(q=>![...T.bat,...T.pit].includes(q.id)).sort((a,b)=>ovrOf(a)-ovrOf(b))[0]||fr.sort((a,b)=>ovrOf(a)-ovrOf(b))[0]; trRelease(N,w); freed=shortName(w); } const r=kmFrSign(N,C.indexOf(c)); return { md:N.S.curMd, avail:c.fm.avail, asked:c.fm.asked, freedForeignSlot:freed, sign:r, team:N.L.players[c.id]&&N.L.players[c.id].team }; })()`);
  rec('FM-CONTRACT', ct.gone ? 'UNVERIFIED' : (!ct.sign && ct.team === 'T') ? 'PASS' : 'FAIL', ct);
  await toMd(B, 117);
  const cpu = await B.ev(`(()=>{ const N=CUR_N,F=offFm(N); const ids=new Set(kmFrCands(N).map(c=>c.id)); return { cpu:F.cpu.map(x=>[x.t,x.n,x.mk,x.why]), stillListed:F.cpu.filter(x=>ids.has(x.id)).length, inTeam:F.cpu.filter(x=>N.L.players[x.id]&&N.L.players[x.id].team===x.t).length, leave:F.leave.filter(x=>x.y===N.S.y).map(x=>[x.t,x.n,x.sc,x.ad,x.why]).slice(0,12), leaveN:F.leave.filter(x=>x.y===N.S.y).length, fill:F.d.fill||null, audit:(offAudit(N).err||[]).length }; })()`);
  rec('FM-CPU', cpu.cpu.length > 0 && cpu.stillListed === 0 && cpu.inTeam === cpu.cpu.length && cpu.leaveN > 0 && cpu.audit === 0 ? 'PASS' : 'FAIL', { note: 'CPU球団も同じ市場から契約し、契約した候補は市場から消える。外国人の退団は成績・適応・年齢・帰国の希望で決める', ...cpu });
  // 画面操作
  const drive = (picks) => B.p.evaluate(async (picks) => { const ev = window.__tmEval, N = ev('CUR_N'); let i = 0; const log = []; const sc = { async pick(t, opts) { const v = picks[i++]; log.push(['pick', t, opts.length, v == null ? opts[opts.length - 1].label : opts[v] ? opts[v].label : '?']); return v == null ? opts.length - 1 : v; }, async info(t, s) { log.push(['info', t, String(s).slice(0, 120)]); }, async rich() { } };
    const hub = ev('tmHubItems')(sc, window.__game, N).find(x => x.lab === '編成センター'); const act = hub.extra.find(x => x[0].startsWith('外国人市場')); await act[1](); return log; }, picks);
  const nC = await B.ev(`kmFrCands(CUR_N).length`);
  const l1 = await drive([0, 0, 0, 1, nC, null]); // 1人目 → 調査を依頼 → 1人目 → 問い合わせ → 生活支援 → もどる
  if (dir) { await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const bl = window.__tmEval(`offPage(CUR_N).tabs.find(t=>t.label==='外国人市場').blocks`); sc.rich('編成センター', () => ({ blocks: bl })); }); await B.p.waitForTimeout(800); await B.p.screenshot({ path: `${dir}/p2d_market.png` }); }
  rec('UI-P2d', l1.filter(x => x[0] === 'info').length >= 3 && B.errs.length === 0 ? 'PASS' : 'FAIL', { log: l1, errs: B.errs.slice(0, 3) });
  // 翌年：監査・画面
  for (let i = 0; i < 20; i++) { const m = await mdOf(B); if (m >= 2 && m < 50) break; await days(B.p, 1); }
  const ny = await B.ev(`(()=>{ const N=CUR_N,F=offFm(N); const fr=Object.fromEntries(Object.keys(N.L.teams).map(t=>{ const T=N.L.teams[t]; return [t,[...T.bat,...T.pit,...(T.fb||[]),...(T.fp||[])].filter(id=>N.L.players[id]&&N.L.players[id].fr).length]; })); const tab=offFmTab(N); const a=offAudit(N); return { y:N.S.y, fr, joined:F.cpu.filter(x=>N.L.players[x.id]&&N.L.players[x.id].team===x.t).length, cpu:F.cpu.length, nan:/NaN|undefined/.test(JSON.stringify(tab)), audit:(a.err||[]).length, auditSample:(a.err||[]).slice(0,3) }; })()`);
  rec('OFF-P2d-REAL', ny.y === 2005 && ny.joined === ny.cpu && Object.values(ny.fr).every(v => v >= 2) && !ny.nan && ny.audit === 0 ? 'PASS' : 'FAIL', { ...ny, sec: Math.round((Date.now() - t0) / 1000) });
  await B.b.close();
  // ---- 適応が悪くても能力は変えない（シーズン中・適応の処理だけを繰り返す） ----
  const C = await load(file, j76, 52); await days(C.p, 1);
  // ---- 調査の段階：費用と日数で幅が狭まる（0にはならない） ----
  const sc0 = await C.ev(`(()=>{ const N=CUR_N,K=N.mgr; const c=kmFrCands(N).find(c=>c.tmScout&&c.fm&&c.fm.stage===0); return { id:c.id, n:c.n, w:c.tmScout.hi-c.tmScout.lo, money:num(K.money) }; })()`);
  const steps = [];
  for (let st = 1; st <= 4; st++) { const r = await C.ev(`(()=>{ const r=offFmScout(CUR_N,'${sc0.id}'); return r; })()`); for (let i = 0; i < 9 && r.ok; i++) { await days(C.p, 1); const sg = await C.ev(`(()=>{ const c=kmFrCands(CUR_N).find(c=>c.id==='${sc0.id}'); return c&&c.fm?c.fm.stage:-1; })()`); if (sg >= st || sg < 0) break; } const w = await C.ev(`(()=>{ const c=kmFrCands(CUR_N).find(c=>c.id==='${sc0.id}'); return c? { w:c.tmScout.hi-c.tmScout.lo, stage:c.fm.stage, est:c.tmScout.ovr } : null; })()`); steps.push({ req: r, after: w }); if (!w) break; }
  const ws = steps.filter(s => s.after).map(s => s.after.w);
  rec('FM-SCOUT', steps[0].req.ok && ws.length >= 3 && ws[0] <= sc0.w && ws[ws.length - 1] < sc0.w && ws.every(w => w > 0) && !steps[3].req.ok && /これ以上/.test(steps[3].req.why || '') ? 'PASS' : (steps.some(s => !s.after) ? 'UNVERIFIED' : 'FAIL'), { start: sc0, steps });
  const ad = await C.ev(`(()=>{ const N=CUR_N,S=N.S,K=N.mgr,my=K.team; K.money=Math.max(num(K.money),60e8); const T=N.L.teams[my]; const w=[...T.fb,...T.fp].map(id=>N.L.players[id]).filter(q=>q&&!q.fr&&!q.ikusei).sort((a,b)=>ovrOf(a)-ovrOf(b))[0]; if(w) trRelease(N,w); const L=kmFrCands(N); const c=L.find(c=>c.fm&&c.fm.st==='FA'&&c.fm.asked&&tmFrCost(c)!=null); if(!c) return { none:true }; const r=kmFrSign(N,L.indexOf(c)); const p=N.L.players[c.id]; if(r||!p) return { sign:r };
    const keys=[...TM_FR_KEYS_B,...TM_FR_KEYS_P,'pot','adp']; const snap=JSON.stringify(keys.map(k=>p[k])); const o0=ovrOf(p); const F=offFm(N), a=F.ad[p.id]; a.v=20; const v0=a.v; for (let i=0;i<30;i++){ a.last=null; offFmAdaptDaily(N); }
    return { n:shortName(p), v0, v1:a.v, same:JSON.stringify(keys.map(k=>p[k]))===snap, ovr:[Math.round(o0),Math.round(ovrOf(p))], txt:offFmAdTxt(a.v) }; })()`);
  rec('FM-ADAPT', !ad.none && ad.same && ad.v1 <= ad.v0 && ad.ovr[0] === ad.ovr[1] ? 'PASS' : (ad.none ? 'UNVERIFIED' : 'FAIL'), { note: '適応が悪くなっても能力の値は変えない（T080の後半）', ...ad });
  process.exit(0);
})();
