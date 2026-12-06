// OFFSEASON 2.0 P3b-2：選手面談・約束・信頼・監督の去就の通知。node off_p3b2.js <html> <md76.json> <out.json> [shotDir]
const { boot, days } = require('./lib'); const fs = require('fs');
async function load(file, json, seed) { const B = await boot(file, { seed }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(300); return B; }
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); };
(async () => {
  const [file, s76, , dir] = process.argv.slice(2); const j76 = fs.readFileSync(s76, 'utf8'); const t0 = Date.now();
  const B = await load(file, j76, 81); if (dir) await B.p.setViewportSize({ width: 390, height: 844 }); await days(B.p, 1);
  // 二軍の野手3人を「一軍で使ってほしい」状態にする（能力を一軍の中央値より上に）
  const setup = await B.ev(`(()=>{ const N=CUR_N,my=N.mgr.team,T=N.L.teams[my],P=id=>N.L.players[id]; const cand=(T.fb||[]).filter(id=>P(id)&&P(id).pos!=='C'&&!P(id).ikusei&&!P(id).fr&&!(num(P(id).inj)>0)).slice(0,3); for(const id of cand){ const p=P(id); for(const a of ['con','pow','eye','spd','fld','arm']) p[a]=Math.max(num(p[a]),82); }
    const out=cand.map(id=>({ id, n: tmName(N,id), wish: ptrWish(N,id) })); return { ids: cand, out, t0: cand.map(id=>JSON.stringify(ptrT(N,id))) }; })()`);
  const [A, Bp, C] = setup.ids;
  const mk = await B.ev(`(()=>{ const N=CUR_N; const a=ptrMeet(N,'${A}','plan','mgr'), b=ptrMeet(N,'${Bp}','plan','coach'), c=ptrMeet(N,'${C}','plan','mgr'); const again=ptrMeet(N,'${A}','explain','mgr'); return { a:a.prom, b:b.prom, c:c.prom, again, ta: ptrT(N,'${A}').mgr, tb: ptrT(N,'${Bp}').coach, tc: ptrT(N,'${C}').mgr }; })()`);
  // C は一軍に上げる（履行）、B は故障（例外）、A は上げない（不履行）
  await B.ev(`(()=>{ const N=CUR_N,T=N.L.teams[N.mgr.team]; T.fb=T.fb.filter(x=>x!=='${C}'); T.bat.push('${C}'); N.L.players['${Bp}'].inj=12; return 1; })()`);
  await days(B.p, 1); const k1 = await B.ev(`(()=>{ const K=ptrStore(CUR_N); return { c: K.prom['${mk.c.id}'].st, tc: ptrT(CUR_N,'${C}').mgr }; })()`);
  for (let i = 0; i < 16; i++) await days(B.p, 1);
  const s1 = await B.ev(`(()=>{ const N=CUR_N,K=ptrStore(N); const pe=(pid,k)=>K.ev.filter(e=>e.pid===pid&&e.k===k).map(e=>e.dt); return { a: K.prom['${mk.a.id}'], b: K.prom['${mk.b.id}'], ta: ptrT(N,'${A}').mgr, tb: ptrT(N,'${Bp}').coach, evA: K.ev.filter(e=>e.pid==='${A}').map(e=>[e.k,e.dt]), evB: K.ev.filter(e=>e.pid==='${Bp}').map(e=>[e.k,e.who,e.dt]), evC: K.ev.filter(e=>e.pid==='${C}').map(e=>[e.k,e.who,e.dt]), bBroken: pe('${Bp}','約束の不履行').length, bEx: pe('${Bp}','約束の例外'), cKept: pe('${C}','約束の履行') }; })()`);
  // もう一度判定・数日進める・セーブして読み直す → 二重に下がらない
  await B.ev(`ptrCheck(CUR_N)`); await B.ev(`ptrCheck(CUR_N)`); await days(B.p, 2);
  const saved = await B.p.evaluate(() => JSON.stringify(window.__game.state));
  const B1 = await load(file, saved, 82); await B1.ev(`ptrCheck(CUR_N)`); await days(B1.p, 2);
  const s2 = await B1.ev(`(()=>{ const N=CUR_N,K=ptrStore(N); return { ta: ptrT(N,'${A}').mgr, tb: ptrT(N,'${Bp}').coach, broken: K.ev.filter(e=>e.id==='pb:${mk.a.id}').length, audit: ptrAudit(N) }; })()`);
  rec('T093-PROMISE', mk.a && mk.b && mk.c && !mk.again.ok && k1.c === 'kept' && JSON.stringify(s1.cKept) === '[4]' && s1.a.st === 'broken' && s1.ta === mk.ta - 8 && s1.b.st === 'exempt' && s1.bBroken === 0 && JSON.stringify(s1.bEx) === '[0]' && s2.ta === s1.ta && s2.tb === s1.tb && s2.broken === 1 && !s2.audit.length ? 'PASS' : 'FAIL',
    { setup: setup.out, made: { a: mk.a.txt, b: mk.b.txt, c: mk.c.txt, within7: mk.again }, kept: Object.assign(k1, { events: s1.evC }), broken: { st: s1.a.st, trust: [mk.ta, s1.ta], events: s1.evA }, exempt: { st: s1.b.st, why: s1.b.why, trust: [mk.tb, s1.tb], events: s1.evB, note: 'コーチへの信頼の+1は故障からの復帰（事実のイベント）。約束の分は下げていない' }, afterRecheckAndReload: s2 });
  // 役割の変更（一軍→二軍）・故障からの復帰を事実として記録
  const side = await B1.ev(`(()=>{ const N=CUR_N,T=N.L.teams[N.mgr.team],P=id=>N.L.players[id]; const dn=T.bat.find(id=>id!=='ME'&&P(id)&&!(num(P(id).inj)>0)&&P(id).pos!=='C'); T.bat=T.bat.filter(x=>x!==dn); T.fb.push(dn); const ij=T.bat.find(id=>id!=='ME'&&P(id)&&!(num(P(id).inj)>0)&&id!==dn); window.__IJ=ij; P(ij).inj=0; return { dn, ij, t0: ptrT(N,dn).mgr }; })()`);
  await days(B1.p, 1); await B1.ev(`(()=>{ CUR_N.L.players[window.__IJ].inj=5; return 1; })()`); await days(B1.p, 1); await B1.ev(`(()=>{ CUR_N.L.players[window.__IJ].inj=0; return 1; })()`); await days(B1.p, 1);
  const sd = await B1.ev(`(()=>{ const N=CUR_N,K=ptrStore(N); return { dnEv: K.ev.filter(e=>e.pid==='${side.dn}').map(e=>[e.k,e.txt,e.dt]), t1: ptrT(N,'${side.dn}').mgr, ijEv: K.ev.filter(e=>e.pid===window.__IJ&&e.k==='故障からの復帰').length, ijAll: K.ev.filter(e=>e.pid===window.__IJ).map(e=>[e.k,e.txt,e.dt,e.d,e.at,e.day,e.y]) }; })()`);
  rec('PTR-FACT', sd.dnEv.some(e => e[0] === '役割の変更' && /二軍へ/.test(e[1])) && sd.t1 === side.t0 - 2 && sd.ijEv === 1 ? 'PASS' : 'FAIL', { side, sd });
  // 影響：信頼は契約・残留の効用だけに（±6%まで）。他球団の選手は0
  const eff = await B1.ev(`(()=>{ const N=CUR_N,my=N.mgr.team,id=N.L.teams[my].bat.find(x=>x!=='ME'),oth=N.L.teams[Object.keys(N.L.teams).find(t=>t!==my)].bat[0]; const t=ptrT(N,id), keep=[t.mgr,t.front]; t.mgr=100; t.front=100; const hi=ptrK(N,id); t.mgr=0; t.front=0; const lo=ptrK(N,id); t.mgr=keep[0]; t.front=keep[1]; return { hi, lo, other: ptrK(N,oth), ren: String(offRenOffer).includes('ptrK'), fa: String(offFaDeclare).includes('ptrK'), statsUntouched: !String(ptrEv).includes('S.bs') }; })()`);
  rec('PTR-EFFECT', eff.hi === 0.06 && eff.lo === -0.06 && eff.other === 0 && eff.ren && eff.fa ? 'PASS' : 'FAIL', eff);
  // 代行中は監督として面談できない
  const act = await B1.ev(`(()=>{ const N=CUR_N; stfResign(N,'試験'); return 1; })()`); await days(B1.p, 1);
  const ac = await B1.ev(`(()=>{ const N=CUR_N,id=N.L.teams[N.mgr.team].bat.find(x=>x!=='ME'); ptrStore(N).last[id]=null; return { acting: stfActing(N), mgr: ptrMeet(N,id,'explain','mgr'), coach: (ptrStore(N).last[id]=null, ptrMeet(N,id,'explain','coach')).ok }; })()`);
  rec('PTR-ACTING', ac.acting && !ac.mgr.ok && ac.coach ? 'PASS' : 'FAIL', ac);
  // 画面
  const ui = await B.p.evaluate(async () => { const ev = window.__tmEval, N = ev('CUR_N'); const it = ev('tmHubItems')({}, window.__game, N).find(x => x.lab === '選手面談'); const pg = it && it.page(); const log = []; let i = 0; const picks = [0, 0, 0, -1];
    const sc = { async pick(t, o, opt) { log.push([t, o.length]); return picks[i++]; }, async info(t, l) { log.push(['info', String(l).slice(0, 60)]); }, say() { } }; let err = null; try { await ev('ptrFlow')(sc, N); } catch (e) { err = String(e).slice(0, 200); } return { item: !!it, secs: pg && pg.blocks.filter(b => b.t === 'sec').map(b => b.title), log, err }; });
  rec('PTR-UI', ui.item && ui.secs && ui.secs.length === 3 && !ui.err ? 'PASS' : 'FAIL', ui);
  if (dir) { await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const ev = window.__tmEval, N = ev('CUR_N'); sc.rich('選手面談', () => ev('ptrPage')(N), { sub: '不満・約束・信頼' }); }); await B.p.waitForTimeout(700); await B.p.screenshot({ path: `${dir}/ptrust.png` }); }
  // 監督の去就の通知：続投決定／退任予定は別のイベント（年に1回）
  const fate = async (seed, fire) => { const X = await load(file, j76, seed); await days(X.p, 1); const y = await X.ev(`CUR_N.S.y`);
    await X.ev(`(()=>{ const K=CUR_N.mgr; if (${fire}) { K.trust=0; K.ty0=CUR_N.S.y-3; K.exp=1; K.contract=CUR_N.S.y; } else { K.trust=95; K.contract=CUR_N.S.y+3; } return 1; })()`);
    for (let i = 0; i < 80; i++) { const s = await X.ev(`[CUR_N.S.y, ocpMd(CUR_N)]`); if (s[0] > y && s[1] >= 3) break; await days(X.p, 1); }
    const r = await X.ev(`(()=>{ const N=CUR_N,K=ptrStore(N); const kinds={}; for(const e of K.ev) if(e.k==='退任予定'||e.k==='続投決定') kinds[e.k]=(kinds[e.k]||0)+1; const per={}; for(const e of K.ev) if(e.k==='退任予定'||e.k==='続投決定') per[e.pid]=(per[e.pid]||0)+1; return { note: K.note, kinds, maxPerPlayer: Math.max(0,...Object.values(per)), out: N.mgr.out||null }; })()`); r.errs = X.errs.slice(0, 2); return r; };
  const stay = await fate(83, false), fired = await fate(84, true);
  rec('T093-NOTICE', Object.keys(stay.note).length === 1 && stay.kinds['続投決定'] > 0 && !stay.kinds['退任予定'] && stay.maxPerPlayer === 1 && Object.keys(fired.note).length === 1 && fired.kinds['退任予定'] > 0 && !fired.kinds['続投決定'] && fired.maxPerPlayer === 1 && fired.out ? 'PASS' : 'FAIL', { stay, fired });
  rec('PAGE-ERR', B.errs.length === 0 && B1.errs.length === 0 && !stay.errs.length && !fired.errs.length ? 'PASS' : 'FAIL', B.errs.concat(B1.errs).slice(0, 3));
  console.log('time', Math.round((Date.now() - t0) / 1000), 's'); process.exit(0);
})();
