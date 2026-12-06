// v1.6 P0-01 tests: T01 (doubleheader, same card twice → 2 entries in every ledger), T02 (re-confirm → 0 increment),
// T03 (140 rounds / 840 games reconciled; save & resume mid-season), 1035-off mode, old (v1.5) save conversion.
// node v16_p01.js <html> <out.json> [oldHtml] [stage=all|quick]
const { boot, newMgrGame, days } = require('./lib');
const fs = require('fs');
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 400)); fs.writeFileSync(process.argv[3], JSON.stringify(R, null, 1)); };
const SNAP = `window.__v16snap = () => { const N=CUR_N,S=N.S,Z=S.tm; const h=s=>{let x=0;for(let i=0;i<s.length;i++)x=(x*31+s.charCodeAt(i))|0;return x;};
  return { st:h(JSON.stringify(S.st)), ps:h(JSON.stringify(S.ps)), bs:h(JSON.stringify(S.bs)), cst:h(JSON.stringify(S.cst||{})), lead:h(JSON.stringify(S.leadV2||{})), leadN:S.leadV2?Object.keys(S.leadV2.games).length:0,
    ai:h(JSON.stringify(S.ai1035?{g:S.ai1035.games,p:S.ai1035.pitches,stat:S.ai1035.stat}:{})), aiN:S.ai1035?S.ai1035.games:0, order:Z.order.length, pen:h(JSON.stringify(Z.pen)), load:h(JSON.stringify(Z.load)), games:h(JSON.stringify(Z.games)), done:S.done }; }; 1`;
async function untilDH(p, ev, maxDays) {
  for (let i = 0; i < maxDays; i += 3) { await days(p, 3); const n = await ev(`Object.values(CUR_N.S.tm.games).filter(G=>G.dh===2).length`); if (n > 0) return true; }
  return false;
}
(async () => {
  const [file, out, oldFile, stage = 'all'] = process.argv.slice(2);
  // ---------- T01 / T02 ----------
  {
    const { b, p, errs, ev } = await boot(file);
    await newMgrGame(p, { team: 'T', league: { T: 1987 } }); await ev(SNAP);
    const found = await untilDH(p, ev, 90);
    const t01 = await ev(`(()=>{ const N=CUR_N,S=N.S,Z=S.tm; const G2=Object.entries(Z.games).filter(([id,G])=>G.dh===2).map(([id,G])=>[id,G])[0]; if(!G2) return {none:true};
      const [id2,g2]=G2; const id1=Object.keys(Z.games).find(id=>{const G=Z.games[id]; return G.dh===1&&G.r===g2.r&&G.h===g2.h&&G.a===g2.a;}); const g1=Z.games[id1];
      const penHas=(G,id)=>[G.h,G.a].every(t=>(G.x[t].pit||[]).every(q=>Z.pen[q[0]]&&Z.pen[q[0]].e.some(x=>x[4]===id)));
      const L=tmLedgerAudit(N);
      return { ids:[id1,id2], sameRound: g1&&g1.r===g2.r, sameDay: g1&&g1.d===g2.d, scores:[g1&&g1.s, g2.s], makeup:[g1&&g1.mk||0, g2.mk||0], r0:[g1&&g1.r0, g2.r0],
        leadV2:[!!S.leadV2.games[id1], !!S.leadV2.games[id2]], ai1035flag:[g1&&g1.a35, g2.a35], pen:[g1&&penHas(g1,id1), penHas(g2,id2)],
        ledger:{games:L.games, lead:L.lead, ai1035:L.ai1035, dh:L.dh, err:L.err, penBad:L.penBad, loadBad:L.loadBad}, plus:Object.keys(Z.games).filter(k=>k.includes('+')).length }; })()`);
    const ok01 = found && !t01.none && t01.ids[0] && t01.ids[0] !== t01.ids[1] && t01.sameRound && t01.leadV2.every(Boolean) && t01.ai1035flag.every(x => x === 1) && t01.pen.every(Boolean) && t01.ledger.err.length === 0 && t01.plus === 0 && t01.ledger.lead.ok === t01.ledger.games && t01.ledger.ai1035 === t01.ledger.games;
    rec('T01', ok01 ? 'PASS' : 'FAIL', t01);
    // T02: replay every game of the last completed round + the doubleheader card, and re-run the confirmation step
    const s0 = await ev(`__v16snap()`);
    const t02 = await ev(`(()=>{ const N=CUR_N,S=N.S,Z=S.tm, r=S.done-1, out={games:[],farm:[],notes:[],toasts:[]}; const res=[];
      const L=Object.values(Z.games).filter(G=>G.k==='R'&&G.r===r); for (const G of L) res.push(playGame(N,S,G.h,G.a,'R',roundMd(S,r),r,out));
      const D=Object.values(Z.games).find(G=>G.dh===2); if (D) { res.push(playGame(N,S,D.h,D.a,'R',roundMd(S,D.r),D.r,out)); res.push(playGame(N,S,D.h,D.a,'R',roundMd(S,D.r),D.r,out)); }
      // confirmation step called again for an already-final game
      const id=Z.order[Z.order.length-1], G=Z.games[id]; tmAfterGame(N,S,{gid:id,fx:{id,r0:G.r0,no:G.no},day:G.d,y:S.y,kind:'R',round:G.r,h:G.h,a:G.a,sp:{},conf:{},plan:null},{hs:9,as:0,app:{},pl:{}},false);
      // ledger adds with the same game ID
      const q=G.x[G.h].pit[0]; tmPenAdd(S,q[0],G.d,q[3],q[2],q[1],id,'R'); const b=G.x[G.h].st[0]; tmLoadAdd(S,b[0],G.d,[b[0],b[1],1,1],4,Z.load[b[0]]&&Z.load[b[0]].g);
      return { replayed: res.length, returned: res.map(x=>x===null?'拒否':'実行'), dupRej:(Z.dupRej||[]).length }; })()`);
    const s1 = await ev(`__v16snap()`);
    const diff = Object.keys(s0).filter(k => s0[k] !== s1[k]);
    rec('T02', diff.length === 0 && t02.returned.every(x => x === '拒否') ? 'PASS' : 'FAIL', { ...t02, changed: diff, before: s0, after: s1 });
    R.pageErrors1 = errs.slice(0, 5);
    if (stage === 'quick') { await b.close(); return; }
    // ---------- T03: rest of the season, with a save & resume around round 70 ----------
    while ((await ev(`CUR_N.S.done`)) < 70) await days(p, 6);
    const mid = await ev(`(()=>{ const a=tmLedgerAudit(CUR_N); return {done:CUR_N.S.done, ok:a.ok, games:a.games, err:a.err}; })()`);
    const json = await p.evaluate(() => JSON.stringify(window.__game.state));
    await b.close();
    const { b: b2, p: p2, errs: e2, ev: ev2 } = await boot(file);
    await p2.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await p2.waitForTimeout(300);
    const resumed = await ev2(`(()=>{ const a=tmLedgerAudit(CUR_N||window.__game.state.npb); return {done:(CUR_N||window.__game.state.npb).S.done, ok:a.ok, games:a.games}; })()`);
    let guard = 0;
    while ((await ev2(`(CUR_N||window.__game.state.npb).S.done < (CUR_N||window.__game.state.npb).S.N`)) && guard++ < 200) await days(p2, 6);
    const t03 = await ev2(`(()=>{ const N=CUR_N,S=N.S; const a=tmLedgerAudit(N), s=tmAuditSeason(N); return { N:S.N, done:S.done, ledger:a, seasonAudit:{ok:s.ok, err:s.err.slice(0,5), games:s.games}, cst:s.catcher }; })()`);
    const L = t03.ledger;
    rec('T03', L.ok && L.games === t03.N * 6 && L.wlt === L.games && L.lead.ok === L.games && L.ai1035 === L.games && t03.seasonAudit.ok && mid.ok && resumed.ok && resumed.games === mid.games && e2.length === 0 ? 'PASS' : 'FAIL',
      { mid, resumed, ...t03, mode: '監督モード（1987阪神＋他球団2004）・通常の日送り・途中で保存→別ページで再開' });
    R.pageErrors2 = e2.slice(0, 5);
    await b2.close();
  }
  // ---------- 1035-off mode: leadV2 is not written; the audit explains why instead of failing ----------
  {
    const { b, p, errs, ev } = await boot(file);
    await p.evaluate(() => { window.__FD_OFF = 1; });
    await newMgrGame(p, { team: 'G' }); await days(p, 18);
    const r = await ev(`(()=>{ const a=tmLedgerAudit(CUR_N); return { games:a.games, ok:a.ok, err:a.err, info:a.info, lead:a.lead, ai:a.ai1035 }; })()`);
    rec('T03-1035off', r.ok && r.games > 0 && r.info.some(t => t.includes('集計対象外')) ? 'PASS' : 'FAIL', r);
    await b.close();
  }
  // ---------- old save (v1.5 / FRANCHISE DNA build) → conversion table ----------
  if (oldFile) {
    const { b, p, ev } = await boot(oldFile);
    await newMgrGame(p, { team: 'T', league: { T: 1987 } });
    let n = 0; for (let i = 0; i < 40 && !n; i++) { await days(p, 3); n = await ev(`Object.keys(CUR_N.S.tm.games).filter(k=>k.endsWith('+')).length`); }
    await days(p, 3);
    const before = await ev(`(()=>{ const S=CUR_N.S,Z=S.tm; return { games:Z.order.length, plus:Z.order.filter(k=>k.endsWith('+')), leadKeys:Object.keys(S.leadV2.games).length, ai:S.ai1035.games, R:Object.values(Z.games).filter(G=>G.k==='R').length }; })()`);
    const json = await p.evaluate(() => JSON.stringify(window.__game.state)); await b.close();
    const { b: b2, p: p2, errs: e2, ev: ev2 } = await boot(file);
    await p2.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await p2.waitForTimeout(300);
    const conv = await ev2(`(()=>{ const N=window.__game.state.npb; CUR_N=CUR_N||N; const Z=tmSeason(N), a=tmLedgerAudit(N); const plusOld=Object.keys(Z.idMap||{}).filter(k=>k.endsWith('+')); return { idv:Z.idv, map:Object.keys(Z.idMap||{}).length, sample:plusOld.slice(0,2).map(k=>[k.replace(/\\+$/,''),Z.idMap[k.replace(/\\+$/,'')],k,Z.idMap[k]]), notes:Object.entries(Z.idNote||{}).slice(0,2), plusLeft:Z.order.filter(k=>k.includes('+')).length, ledger:{games:a.games, lead:a.lead, err:a.err, info:a.info} }; })()`);
    await days(p2, 6);
    const after = await ev2(`(()=>{ const a=tmLedgerAudit(CUR_N), s=tmAuditSeason(CUR_N); return { games:a.games, lead:a.lead, err:a.err, seasonOk:s.ok }; })()`);
    const ok = n > 0 && conv.idv === 2 && conv.plusLeft === 0 && conv.map === before.games && conv.ledger.lead.oldMiss === before.R - before.leadKeys && conv.ledger.err.length === 0 && after.err.length === 0 && after.seasonOk && e2.length === 0;
    rec('COMPAT-ID', ok ? 'PASS' : 'FAIL', { before, conv, after, errs: e2.slice(0, 3) });
    await b2.close();
  }
})().catch(e => { console.error('FAIL', e); R.crash = String(e.stack || e); fs.writeFileSync(process.argv[3], JSON.stringify(R, null, 1)); process.exit(1); });
