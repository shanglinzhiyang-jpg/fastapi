// OFFSEASON 2.0 P2a tests (release / reserve / free market / waiver / tryout). node off_p2a.js <html> <md76-state.json> <out.json>
const { boot, days } = require('./lib');
const fs = require('fs');
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 600)); fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); };
async function load(file, json, seed) { const B = await boot(file, { seed: seed || 91 }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(300); return B; }
const N0 = `(CUR_N||window.__game.state.npb)`;
async function toMd(B, md, y) { for (let i = 0; i < 500; i++) { const s = await B.ev(`(()=>{ const S=${N0}.S; return { y:S.y, md:S.curMd }; })()`); if ((y == null || s.y >= y) && s.md >= md) return s; await days(B.p, 1); } return null; }
async function toDay(B, d) { for (let i = 0; i < 60; i++) { if (await B.ev(`tmNowDay(${N0})`) >= d) return; await days(B.p, 1); } }
(async () => {
  const [file, st, out] = process.argv.slice(2); const json0 = fs.readFileSync(st, 'utf8'); const t0 = Date.now();
  const B = await load(file, json0); await days(B.p, 1);
  // ---- T40 / T082：ウエイバー（シーズン中）：優先順の球団だけが契約を引き継ぐ・期限後の請求は拒否・不請求なら自由契約 ----
  const wv1 = await B.ev(`(()=>{ const N=CUR_N, my=N.mgr.team, T=N.L.teams[my], P=id=>N.L.players[id]; const L=[...T.fb,...T.fp].filter(id=>id!=='ME'&&P(id)&&!P(id).fr).sort((a,b)=>ovrOf(P(a))-ovrOf(P(b)));
      // 枠のある球団を2つ用意（なければ二軍の選手を外して空ける）
      const order=offWvOrder(N,my); const room=[]; for (const t of order) { if (room.length>=2) break; if (offRosterN(N,t)>=70) { const w=[...(N.L.teams[t].fb||[]),...(N.L.teams[t].fp||[])].map(P).filter(Boolean).sort((a,b)=>kmTV(a)-kmTV(b))[0]; if (w) trRelease(N,w); } if (offRosterN(N,t)<70) room.push(t); }
      const r1=offWaiver(N,my,L[0]), w=r1.case; w.claims={}; const lo=room[1], hi=room[0]; const c1=offWvClaim(N,w.id,lo), c2=offWvClaim(N,w.id,hi), self=offWvClaim(N,w.id,my); const con0=JSON.stringify(offCon(N,L[0]).yrs);
      const r2=offWaiver(N,my,L[1]), w2=r2.case; w2.claims={};
      return { pid:L[0], pid2:L[1], key:w.id, key2:w2.id, due:w.due, order:w.order, claimants:[lo,hi], expected:w.order.find(t=>[lo,hi].includes(t)), c:[c1,c2,self], con0 }; })()`);
  await toDay(B, wv1.due); // 期限の当日：まだ受け付ける
  const atDue = await B.ev(`(()=>{ const N=CUR_N, w=offP2(N).wv['${wv1.key}']; return { day:tmNowDay(N), st:w.st }; })()`);
  await days(B.p, 1); // 締切の翌日に決定
  const wvR = await B.ev(`(()=>{ const N=CUR_N, P2=offP2(N), w=P2.wv['${wv1.key}'], w2=P2.wv['${wv1.key2}'], p=N.L.players['${wv1.pid}'], p2=N.L.players['${wv1.pid2}']; const late=offWvClaim(N,'${wv1.key}',TEAMS.map(t=>t.id).find(t=>t!==w.from&&!w.claims[t])); return { st:w.st, to:w.to, team:p.team, conSame:JSON.stringify(offCon(N,'${wv1.pid}').yrs)==='${wv1.con0}'.replace(/\\\\"/g,'"'), late:{ ok:late.ok, why:late.why }, st2:w2.st, team2:p2.team, market:P2.rel['${wv1.pid2}']&&P2.rel['${wv1.pid2}'].st }; })()`);
  rec('T082', wvR.st === '獲得' && wvR.to === wv1.expected && wvR.team === wv1.expected && !wvR.late.ok && /期限/.test(wvR.late.why || '') ? 'PASS' : 'FAIL', { claimants: wv1.claimants, order: wv1.order.slice(0, 6), expectedWinner: wv1.expected, result: wvR });
  rec('T40', wvR.st === '獲得' && wvR.st2 === '不請求→自由契約' && wvR.team2 === null && wvR.market === '自由契約' && !wv1.c[2].ok ? 'PASS' : 'FAIL', { claimed: { st: wvR.st, to: wvR.to }, unclaimed: { st: wvR.st2, team: wvR.team2, market: wvR.market }, selfClaim: wv1.c[2] });
  // ---- T41：戦力外通告（まだ球団の保有）・保留名簿・自由契約を分ける ----
  await toMd(B, 95);
  const t41a = await B.ev(`(()=>{ const N=CUR_N, P2=offP2(N), y=N.S.y, my=N.mgr.team; const e=Object.entries(P2.rel).find(([,r])=>r.y===y&&r.st==='通告'&&r.from!==my&&r.intent==='現役続行')||Object.entries(P2.rel).find(([,r])=>r.y===y&&r.st==='通告'&&r.from!==my); const [id,r]=e; const p=N.L.players[id]; const ids=[...N.L.teams[r.from].bat,...N.L.teams[r.from].pit,...(N.L.teams[r.from].fb||[]),...(N.L.teams[r.from].fp||[])];
      const offer=offFmOffer(N,my,id,1e7,1); return { id, n:r.n, from:r.from, team:p.team, onList:ids.includes(id), counted:offRosterN(N,r.from), listLen:ids.length, offer:{ ok:offer.ok, why:offer.why } }; })()`);
  // 自分の球団：AIの案から1人を通告し、別の1人は通告しない（勝手に通告されない）
  const mine = await B.ev(`(()=>{ const N=CUR_N, my=N.mgr.team, C=offRelCands(N,my); const r=offRelNotify(N,my,C[0].id,C[0].why,'監督'); return { id:C[0].id, r, autoMine:Object.values(offP2(N).rel).filter(x=>x.from===my&&x.by==='CPU').length }; })()`);
  await toMd(B, 111);
  const t41b = await B.ev(`(()=>{ const N=CUR_N, P2=offP2(N), y=N.S.y, my=N.mgr.team, res=P2.res[y]; const r=P2.rel['${t41a.id}'], p=N.L.players['${t41a.id}']; const uns=res[my].unsigned[0]; const offU=uns?offFmOffer(N,TEAMS.map(t=>t.id).find(t=>t!==my),uns,1e7,1):null;
      return { st:r.st, team:p?p.team:null, inReserve:res[r.from].ids.includes('${t41a.id}'), unsigned:uns?{ id:uns, inReserve:res[my].ids.includes(uns), team:N.L.players[uns].team, market:!!P2.rel[uns], offer:offU&&{ ok:offU.ok, why:offU.why } }:null, mineSt:P2.rel['${mine.id}']&&P2.rel['${mine.id}'].st }; })()`);
  rec('T41', t41a.team === t41a.from && t41a.onList && t41a.counted < t41a.listLen && !t41a.offer.ok && /公示の前/.test(t41a.offer.why) && !t41b.inReserve && (t41b.st === '自由契約' || t41b.st === '契約' || t41b.st === '引退' || t41b.st === '独立リーグ・海外') && (t41b.st !== '自由契約' || t41b.team === null) && t41b.unsigned && t41b.unsigned.inReserve && t41b.unsigned.team && !t41b.unsigned.market && !t41b.unsigned.offer.ok && mine.autoMine === 0 ? 'PASS' : 'FAIL', { notified: t41a, afterReserveDay: t41b, mine });
  // ---- T42：複数の提示を受けても1球団だけと契約 ／ T081：トライアウト不参加でも交渉できる ----
  const t42p = await B.ev(`(()=>{ const N=CUR_N, P2=offP2(N), my=N.mgr.team; const fm=Object.entries(P2.rel).filter(([id,r])=>r.st==='自由契約'&&N.L.players[id]&&!N.L.players[id].team&&!N.L.players[id].fr); const [a]=fm[0]; const ts=TEAMS.map(t=>t.id).filter(t=>t!==my&&offRosterN(N,t)<68).slice(0,2); const o1=offFmOffer(N,ts[0],a,8e6,1), o2=offFmOffer(N,ts[1],a,9e6,1), o3=offFmOffer(N,my,a,7e6,1);
      const nonP=fm.find(([id,r])=>id!==a&&(!r.tryout||!r.tryout.join))||fm[1]; if (nonP) { nonP[1].tryout=nonP[1].tryout&&!nonP[1].tryout.join?nonP[1].tryout:{ join:0, forced:1 }; } const o4=nonP?offFmOffer(N,my,nonP[0],2e7,1):null; return { a, n:P2.rel[a].n, offers:Object.keys(P2.rel[a].offers), o:[o1.ok,o2.ok,o3.ok], nonP:nonP&&nonP[0], o4 }; })()`);
  await toMd(B, 116);
  const t42 = await B.ev(`(()=>{ const N=CUR_N, P2=offP2(N), r=P2.rel['${t42p.a}'], p=N.L.players['${t42p.a}'], tx=Object.keys(offTxStore(N).tx).filter(k=>k.startsWith('fm:'+N.S.y+':${t42p.a}:')&&offTxStore(N).tx[k].res.ok); const q=${t42p.nonP ? `P2.rel['${t42p.nonP}']` : 'null'}; return { st:r.st, to:r.to, team:p.team, txOk:tx.length, offersLeft:Object.keys(r.offers||{}).length, others:r.sign&&r.sign.others, non:q&&{ st:q.st, to:q.to, tryout:q.tryout } }; })()`);
  rec('T42', t42p.offers.length >= 2 && t42.st === '契約' && t42.team === t42.to && t42.txOk === 1 && t42.offersLeft === 0 && t42.others && t42.others.length >= 1 ? 'PASS' : 'FAIL', { offers: t42p.offers, result: t42 });
  // 年を越す：未契約の選手が残り（消えない）、記録もある
  await toMd(B, 5, (await B.ev(`${N0}.S.y`)) + 1);
  const t081 = await B.ev(`(()=>{ const N=CUR_N, P2=offP2(N); const un=Object.entries(P2.rel).filter(([,r])=>r.st==='未所属'); return { carried:un.length, exist:un.filter(([id])=>N.L.players[id]&&!N.L.players[id].team).length, arc:un.filter(([id])=>P2.arc[id]).length, ex:un.slice(0,3).map(([id,r])=>[r.n,r.y,!!N.L.players[id],(P2.arc[id]||{}).why]), md:N.S.curMd, audit:offAudit(N).err, roster:TEAMS.map(t=>offRosterN(N,t.id)), trim:(offDrStore(N).trim||[]).length }; })()`);
  rec('T081', t42.non && t42.non.st === '契約' && t42.non.tryout && !t42.non.tryout.join && t081.carried > 0 && t081.exist === t081.carried && t081.arc === t081.carried ? 'PASS' : 'FAIL', { nonParticipant: t42.non, carried: t081 });
  const json1 = await B.p.evaluate(() => JSON.stringify(window.__game.state)); await B.b.close();
  // ---- 実際の運用：9月→翌年の開幕後（監督は何もしない）。CPU球団の放出・市場・年度の切り替えの人数 ----
  const B4 = await load(file, json0, 94); const tr = Date.now();
  await toMd(B4, 31, 2005);
  const real = await B4.ev(`(()=>{ const N=CUR_N, P2=offP2(N), my=N.mgr.team; const rel=Object.values(P2.rel).filter(r=>r.y===2004||r.st==='未所属'); const by=f=>rel.reduce((m,r)=>{ const k=f(r); m[k]=(m[k]||0)+1; return m; },{}); return { st:by(r=>r.st), intent:by(r=>r.intent), perTeam:by(r=>r.from||'—'), mineByCpu:rel.filter(r=>r.from===my&&r.by==='CPU').length, signed:rel.filter(r=>r.st==='契約').length, roster:TEAMS.map(t=>offRosterN(N,t.id)), trim:(offDrStore(N).trim||[]).length, audit:offAudit(N).err, page:richLines(offPage(N)).filter(s=>/NaN|undefined/.test(s)).slice(0,3) }; })()`);
  rec('OFF-P2a-REAL', !real.audit.length && !real.page.length && real.mineByCpu === 0 && real.roster.every(n => n <= 70) ? 'PASS' : 'FAIL', { ...real, sec: Math.round((Date.now() - tr) / 1000) });
  R.pageErrors = [...B4.errs].slice(0, 6); R.sec = Math.round((Date.now() - t0) / 1000);
  await B4.b.close(); fs.writeFileSync(out, JSON.stringify(R, null, 1));
})().catch(e => { console.error('FAIL', e); R.crash = String(e.stack || e); fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); process.exit(1); });
