// 国際大会と交流試合（INTL-1）。node off_intl1.js <html> <out.json> [shotDir]
const { boot, newMgrGame, days } = require('./lib'); const fs = require('fs');
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(process.argv[3], JSON.stringify(R, null, 1)); };
async function mk(file, yr, seed) { const B = await boot(file, { seed }); const L = {}; for (const t of ['G', 'T', 'D', 'YB', 'C', 'S', 'H', 'L', 'F', 'M', 'Bu', 'BW']) L[t] = yr; await newMgrGame(B.p, { team: 'D', league: L });
  await B.ev(`(()=>{ window.__OFFPA = 0; const f = tmAfterGame; tmAfterGame = function (N, S, cur, res) { try { if (cur && cur.kind === 'R') for (const b of Object.values(res.bl || {})) window.__OFFPA += num(b[0]); } catch (e) { } return f.apply(this, arguments); }; return 1; })()`); return B; }
const until = async (B, cond, max) => { for (let i = 0; i < max; i++) { let ok = false; try { ok = await B.ev(cond); } catch (e) { ok = false; } if (ok) return true; await days(B.p, 1); } return false; };
const offOk = `(()=>{ const S=CUR_N.S; let pa=0; for(const a of Object.values(S.bs||{})) pa+=num(a[B.PA]); return { pa, off: window.__OFFPA, same: pa===window.__OFFPA }; })()`;
(async () => {
  const [file, , dir, part] = process.argv.slice(2); const t0 = Date.now(); const errs = []; const P = k => !part || part.split(',').includes(k);
  // A：2004年（アテネ五輪・シーズン中）：代表は8月の大会の期間に一軍からいなくなり、1球団2人まで。終われば戻る
  if (P('A')) {
  const A = await mk(file, 2004, 121);
  await until(A, `!!CUR_N.S&&ocpMd(CUR_N)>=73`, 80);
  const a1 = await A.ev(`(()=>{ const N=CUR_N,K=intlStore(N),pre=K.pre['2004'],H=K.hold['2004']; if(!pre) return null; const ids=[...pre.bats,...pre.sps,...pre.rps]; const per={}; for(const id of ids){ const t=N.L.players[id].team; per[t]=(per[t]||0)+1; } const on1=ids.filter(id=>{ const p=N.L.players[id],T=N.L.teams[p.team]; return T&&(T.bat.includes(id)||T.pit.includes(id)); }); const pa=Object.fromEntries(ids.map(id=>[id,num(N.S.bs[id]&&N.S.bs[id][B.PA])+num(N.S.ps[id]&&N.S.ps[id][Pp.OUT])])); return { md: ocpMd(N), n: ids.length, maxPerTeam: Math.max(...Object.values(per)), on1: on1.length, pa, my: ids.filter(id=>N.L.players[id].team===N.mgr.team).length }; })()`);
  await until(A, `ocpMd(CUR_N)>=78`, 10);
  const a2 = await A.ev(`(()=>{ const N=CUR_N,K=intlStore(N),pre=K.pre['2004'],ids=[...pre.bats,...pre.sps,...pre.rps]; const on1=ids.filter(id=>{ const p=N.L.players[id],T=N.L.teams[p.team]; return T&&(T.bat.includes(id)||T.pit.includes(id)); }); const pa=Object.fromEntries(ids.map(id=>[id,num(N.S.bs[id]&&N.S.bs[id][B.PA])+num(N.S.ps[id]&&N.S.ps[id][Pp.OUT])])); const IH=(N.IH||[]).find(e=>e.y===2004&&e.kind==='oly'); return { md: ocpMd(N), on1: on1.length, pa, ih: IH&&{ result: IH.result, games: (IH.games||[]).length, box: IH.box?{b:Object.keys(IH.box.b).length,p:Object.keys(IH.box.p).length,games:IH.box.games}:null, roster: (IH.roster||[]).length, rosterSame: JSON.stringify((IH.roster||[]).map(r=>r[0]).sort())===JSON.stringify(ids.slice().sort()), hurt: IH.hurt } }; })()`);
  await until(A, `ocpMd(CUR_N)>=80`, 6);
  const a3 = await A.ev(`(()=>{ const N=CUR_N,K=intlStore(N),pre=K.pre['2004'],ids=[...pre.bats,...pre.sps,...pre.rps]; const back=ids.filter(id=>{ const p=N.L.players[id],T=N.L.teams[p.team]; return T&&(T.bat.includes(id)||T.pit.includes(id)); }).length; const inj=ids.filter(id=>num(N.L.players[id].inj)>0).length; return { md: ocpMd(N), back, inj, n: ids.length, flag: !!K.hold['2004'].__back }; })()`);
  const noPlay = a1 && a2 && Object.keys(a1.pa).every(id => a1.pa[id] === a2.pa[id]);
  const offA = await A.ev(offOk);
  rec('INTL-OLY', a1 && a1.n >= 24 && a1.maxPerTeam <= 2 && a1.on1 === 0 && a2.on1 === 0 && noPlay && a2.ih && a2.ih.box && a2.ih.box.games >= 5 && a2.ih.rosterSame && a3.flag && a3.back + a3.inj >= a3.n - 2 && offA.same ? 'PASS' : 'FAIL', { selected: a1 && { md: a1.md, n: a1.n, maxPerTeam: a1.maxPerTeam, onFirstTeam: a1.on1, mine: a1.my }, duringHold: a2 && { md: a2.md, onFirstTeam: a2.on1, officialStatsUnchanged: noPlay, changed: a1 && Object.keys(a1.pa).filter(id => a1.pa[id] !== a2.pa[id]) }, tournament: a2 && a2.ih, after: a3, officialPA: offA });
  errs.push(...A.errs); }
  if (P('B')) {
  // B：2017年（WBC・3月）と台日交流試合（3月）：2016年から進める
  const Bq = await mk(file, 2016, 122);
  await until(Bq, `!!CUR_N.S&&CUR_N.S.y>=2017&&ocpMd(CUR_N)>=24`, 140);
  const b1 = await Bq.ev(`(()=>{ const N=CUR_N,IH=(N.IH||[]).find(e=>e.y===2017&&e.kind==='wbc'),K=intlStore(N),EX=(N.EX||[]).filter(e=>e.k==='taiwan'); const tw=EX.find(e=>e.y===2017); return { wbc: IH&&{ result: IH.result, games:(IH.games||[]).length, box: IH.box&&{ b:Object.keys(IH.box.b).length, p:Object.keys(IH.box.p).length, games: IH.box.games }, roster:(IH.roster||[]).length, hurt: IH.hurt, eff: K.eff['2017:wbc'] }, taiwan: tw&&{ title: tw.title, result: tw.result, lines: tw.lines, tid: tw.tid, box: tw.box&&{ b:Object.keys(tw.box.b).length, games: tw.box.games }, note: tw.note }, taiwanYears: EX.map(e=>e.y) }; })()`);
  const offB = await Bq.ev(offOk);
  rec('INTL-WBC', b1.wbc && b1.wbc.box && b1.wbc.box.games >= 3 && b1.wbc.roster >= 25 && b1.wbc.eff && Array.isArray(b1.wbc.hurt) ? 'PASS' : 'FAIL', b1.wbc);
  rec('INTL-TAIWAN', b1.taiwan && b1.taiwan.box && b1.taiwan.box.games === 2 && b1.taiwan.box.b > 5 && /CPBL/.test(b1.taiwan.result + b1.taiwan.lines.join('')) && offB.pa === 0 ? 'PASS' : 'FAIL', Object.assign({}, b1.taiwan, { years: b1.taiwanYears, officialPA: offB, note: 'officialPA.pa＝2017年の開幕の前の公式戦の打席（台日交流試合・WBCの後でも0）' }));
  errs.push(...Bq.errs); }
  if (P('C')) {
  // C：2019年（プレミア12・11月）
  const C = await mk(file, 2019, 123);
  await until(C, `!!CUR_N.S&&ocpMd(CUR_N)>=105`, 100);
  const c1 = await C.ev(`(()=>{ const N=CUR_N,L=(N.IH||[]).filter(e=>e.kind==='p12'),E=L.find(e=>e.y===2019); return { n: L.length, e: E&&{ result:E.result, games:E.games.map(g=>[g.lab,g.win?'○':'●',g.hs+'-'+g.as,g.opp]), box: E.box&&{ b:Object.keys(E.box.b).length, p:Object.keys(E.box.p).length, games:E.box.games }, roster:(E.roster||[]).length, hurt:E.hurt }, title: E?intlTitle(E):null, ev: N.S.ev.p12, again: (()=>{ const n0=(N.IH||[]).length; exDaily(CUR_G,N,N.S,0,106,{notes:[],toasts:[]}); return (N.IH||[]).length===n0; })() }; })()`);
  const offC = await C.ev(offOk);
  rec('INTL-P12', c1.n === 1 && c1.e && c1.e.games.length >= 6 && c1.e.box && c1.e.box.games === c1.e.games.length && c1.e.roster >= 25 && /プレミア12/.test(c1.title) && c1.again && offC.same ? 'PASS' : 'FAIL', Object.assign(c1, { officialPA: offC }));
  if (dir) { await C.p.setViewportSize({ width: 390, height: 844 }); await C.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const ev = window.__tmEval, N = ev('CUR_N'); sc.rich('国際大会', () => ev('intlPage')(N), { sub: 'WBC・五輪・プレミア12・交流試合' }); }); await C.p.waitForTimeout(700); await C.p.screenshot({ path: `${dir}/intl.png` }); }
  const ui = await C.ev(`(()=>{ const it=tmHubItems({},window.__game,CUR_N).find(x=>x.lab==='国際大会'); const pg=it&&it.page(); let blk=null; try { const E=(CUR_N.IH||[]).find(e=>e.kind==='p12'); blk = typeof intlBlocks==='function' && E ? intlBlocks(CUR_N, E).length : null; } catch(e){ blk='err:'+String(e).slice(0,80); } return { item:!!it, secs: pg&&pg.blocks.filter(b=>b.t==='sec').map(b=>b.title), rows: pg&&pg.blocks.filter(b=>b.t==='table').map(b=>b.rows.length), intlBlocks: blk }; })()`);
  rec('INTL-UI', ui.item && ui.secs && ui.secs.length === 3 && ui.rows[0] >= 1 ? 'PASS' : 'FAIL', ui);
  errs.push(...C.errs); }
  if (P('D')) {
  // D：2018年（日米野球・11月）と1988年（昭和の日米野球）・1987年（開催なし）
  const D = await mk(file, 2018, 124); await until(D, `!!CUR_N.S&&ocpMd(CUR_N)>=106`, 100);
  const d1 = await D.ev(`(()=>{ const E=(CUR_N.EX||[]).find(e=>e.k==='nichibei'&&e.y===2018); return E&&{ result:E.result, lines:E.lines.length, box:E.box&&{ b:Object.keys(E.box.b).length, games:E.box.games } }; })()`); errs.push(...D.errs);
  const E = await mk(file, 1988, 125); await until(E, `!!CUR_N.S&&ocpMd(CUR_N)>=106`, 100);
  const e1 = await E.ev(`(()=>{ const L=(CUR_N.EX||[]).filter(e=>e.k==='nichibei'); return { years: L.map(e=>e.y), e: L[0]&&{ title:L[0].title, result:L[0].result, games:L[0].lines.length, box:L[0].box&&L[0].box.games }, plan87: exPlan(1987).some(x=>x[0]==='nichibei'), plan88: exPlan(1988).some(x=>x[0]==='nichibei'), plan2002: exPlan(2002).some(x=>x[0]==='nichibei') }; })()`); errs.push(...E.errs);
  rec('INTL-NICHIBEI', d1 && d1.box && d1.box.games === 6 && e1.years.includes(1988) && e1.e && e1.e.box >= 5 && !e1.plan87 && e1.plan88 && e1.plan2002 ? 'PASS' : 'FAIL', { y2018: d1, y1988: e1 });
  }
  rec('PAGE-ERR', errs.length === 0 ? 'PASS' : 'FAIL', errs.slice(0, 3));
  console.log('time', Math.round((Date.now() - t0) / 1000), 's'); process.exit(0);
})();
