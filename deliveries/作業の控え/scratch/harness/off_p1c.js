// OFFSEASON 2.0 P1c tests (posting / overseas). node off_p1c.js <html> <md100-state.json> <out.json>
const { boot, days } = require('./lib');
const fs = require('fs');
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 600)); fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); };
async function load(file, json, seed) { const B = await boot(file, { seed: seed || 41 }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(300); return B; }
const N0 = `(CUR_N||window.__game.state.npb)`;
async function toMd(B, md, y) { for (let i = 0; i < 500; i++) { const s = await B.ev(`(()=>{ const S=${N0}.S; return { y:S.y, md:S.curMd }; })()`); if ((y == null || s.y >= y) && s.md >= md) return s; await days(B.p, 1); } return null; }
async function toDay(B, d) { for (let i = 0; i < 200; i++) { if (await B.ev(`tmNowDay(${N0})`) >= d) return; await days(B.p, 1); } }
// 自分の球団の選手で案件を作る（希望を出したのと同じ形）
const MK = `(id,team)=>{ const N=CUR_N, y=N.S.y, P=offPostStore(N), key=offPostKey(y,id); const E=offMlbEst(N,id); P.cases[key]={ id:key, kind:'ポスティング', pid:id, team, y, st:'承認待ち', d0:tmNowDay(N), due:tmNowDay(N)+8, wish:2, est:E, ops:offPostOpinions(N,id,team,E), offers:[], log:[[tmNowDay(N),'試験：希望']] }; (P.talk[id]=P.talk[id]||[]).push({ y, d:tmNowDay(N), wish:'メジャー挑戦', dec:null }); return key; }`;
(async () => {
  const [file, st, out] = process.argv.slice(2); const json0 = fs.readFileSync(st, 'utf8'); const t0 = Date.now();
  const B = await load(file, json0);
  // ---- T24 / T25：譲渡金の累進・マイナー契約 ／ T27：25歳・6季 ----
  const t24 = await B.ev(`(()=>{ const N=window.__game.state.npb; CUR_N=N; const f=[0,10e6,25e6,50e6,100e6].map(offPostFee); const r=offPostRule(N); const src=N.L.players[N.L.teams.G.bat[0]], L=N.L; const mk=(age,yrs)=>{ const q=JSON.parse(JSON.stringify(src)); q.id=newId(L); q.age=age; q.yrs=yrs; L.players[q.id]=q; const v=offPostPool(N,q); delete L.players[q.id]; return v; };
      return { fee:f, minor:Math.round(6e6*r.minor), pool:[mk(23,6),mk(27,4),mk(27,6),mk(25,5)] }; })()`);
  rec('T24', t24.fee.join() === [0, 2e6, 5e6, 9375000, 16875000].join() ? 'PASS' : 'FAIL', { fees: t24.fee, note: '保証0・1000万・2500万・5000万・1億ドル' });
  rec('T25', t24.minor === 1500000 ? 'PASS' : 'FAIL', { bonus: 6e6, fee: t24.minor });
  rec('T27', t24.pool[0].limited && t24.pool[1].limited && !t24.pool[2].limited && !t24.pool[3].limited ? 'PASS' : 'FAIL', { age23: t24.pool[0], age27_5seasons: t24.pool[1], age27_7seasons: t24.pool[2], age25_6seasons: t24.pool[3] });
  // 11月上旬まで進める（希望・CPUの判断が出る）
  await toMd(B, 101);
  const keys = await B.ev(`(()=>{ const N=CUR_N, my=N.mgr.team, T=N.L.teams[my], mk=${MK}; const sc=id=>offScoreCache(N,id)||0; const ids=[...T.bat,...T.pit].filter(id=>id!=='ME'&&!N.L.players[id].fr&&!Object.values(offPostStore(N).cases).some(c=>c.pid===id)).sort((a,b)=>sc(b)-sc(a));
      const ok=ids.find(id=>!offPostPool(N,N.L.players[id]).limited), lim=ids.find(id=>offPostPool(N,N.L.players[id]).limited), fail=ids.find(id=>id!==ok&&id!==lim&&!offPostPool(N,N.L.players[id]).limited);
      return { ok:mk(ok,my), lim:lim?mk(lim,my):null, fail:mk(fail,my), names:[ok,lim,fail].map(id=>id&&tmName(N,id)) }; })()`);
  // ---- T21：承認の前は海外契約できない ----
  const t21 = await B.ev(`(()=>{ const N=CUR_N, c=offPostStore(N).cases['${keys.ok}']; c.offers=[{ tm:0, n:'試験球団', kind:'メジャー', G:10e6, yrs:2, aav:5e6, bonus:0, inc:0, opt:null, d:tmNowDay(N), need:0.5 }]; const r=offPostAgree(N,c.id,0); const team=N.L.players[c.pid].team; c.offers=[]; return { st:c.st, r, team }; })()`);
  rec('T21', !t21.r.ok && /承認の前/.test(t21.r.why || '') && t21.team ? 'PASS' : 'FAIL', t21);
  // 承認して公示（3件）。失敗用の案件は提示を消し、期限の不成立を待つ。T28 用に為替を途中で変える
  const start = await B.ev(`(()=>{ const N=CUR_N, P=offPostStore(N); const out={}; for (const k of ['${keys.ok}','${keys.fail}'${keys.lim ? `,'${keys.lim}'` : ''}]) { const r=offPostDecide(N,k,true,'試験：容認','監督'); out[k]={ ok:r.ok, why:r.why, st:P.cases[k].st, start:P.cases[k].start, end:P.cases[k].end, fx:P.cases[k].fx, n:P.cases[k].offers.length, recv:Object.keys(offFin(N,P.cases[k].team).recv).filter(x=>x.includes(P.cases[k].pid)).length }; }
      P.cases['${keys.fail}'].offers=[]; const oc=offCfg(N); oc.cfg.ruleMode='custom'; oc.cfg.custom['posting.fx']=100; return out; })()`);
  // ---- T075：同じ国内成績でも年齢・守備位置・球団の需要で海外の提示が変わる。推定は保証額として扱わない ----
  const t075 = await B.ev(`(()=>{ const N=CUR_N, L=N.L, S=N.S, P=offPostStore(N), c=P.cases['${keys.ok}']; const src=L.players[c.pid]; const mk=(age,pos,role)=>{ const q=JSON.parse(JSON.stringify(src)); q.id=newId(L); q.age=age; q.pos=pos; if (role) q.role=role; L.players[q.id]=q; if (S.bs[src.id]) S.bs[q.id]=S.bs[src.id].slice(); if (S.ps[src.id]) S.ps[q.id]=S.ps[src.id].slice(); OFF_SC={ key:null, m:{} }; const e=offMlbEst(N,q.id); delete L.players[q.id]; delete S.bs[q.id]; delete S.ps[q.id]; return e; };
      const a=mk(25,src.pos,src.role), b=mk(32,src.pos,src.role), cpos=mk(25,src.pos==='P'?'C':'P',src.pos==='P'?null:'SP'); const G=c.offers.filter(o=>o.kind==='メジャー').map(o=>o.G); return { age25:a.aav.std, age32:b.aav.std, otherPos:cpos.aav.std, talent:[a.talent,b.talent], offersG:[Math.min(...G),Math.max(...G)], nOffers:c.offers.length, recvDuring:Object.keys(offFin(N,c.team).recv).filter(x=>x.includes(c.pid)).length, est:c.est.G }; })()`);
  rec('T075', t075.age25 !== t075.age32 && t075.age25 !== t075.otherPos && t075.offersG[0] < t075.offersG[1] && t075.recvDuring === 0 ? 'PASS' : 'FAIL', t075);
  // ---- T076：高額でも規則違反の提示は選べない ----
  let t076 = null;
  if (keys.lim) t076 = await B.ev(`(()=>{ const N=CUR_N, c=offPostStore(N).cases['${keys.lim}']; c.offers.push({ tm:1, n:'違反の試験球団', kind:'メジャー', G:200e6, yrs:7, aav:28e6, bonus:0, inc:0, opt:null, d:tmNowDay(N), need:0.9, test:1 }); const i=c.offers.length-1; const bad=offPostValid(N,c,c.offers[i]); const r=offPostAgree(N,c.id,i); return { pool:c.pool, bad, agree:{ ok:r.ok, why:r.why }, st:c.st }; })()`);
  rec('T076', t076 && t076.bad && !t076.agree.ok && t076.st === '交渉中' ? 'PASS' : (t076 ? 'FAIL' : 'UNVERIFIED'), t076 || { note: '25歳・6季の対象の選手が自軍にいない' });
  // 選択の日まで → 合意（ok）・期限 → 不成立（fail）
  const okEnd = start[keys.ok].end, failEnd = start[keys.fail].end;
  await toDay(B, Math.max(okEnd, failEnd) + 1);
  const res = await B.ev(`(()=>{ const N=CUR_N, P=offPostStore(N); const g=k=>{ const c=P.cases[k], p=N.L.players[c.pid]; return { n:tmName(N,c.pid), st:c.st, team:p.team, mlbY:p.mlbY||null, fee:c.fee||null, cmp:c.cmp, fail:c.fail||null, pick:c.pick&&c.offers[c.pick.idx], voided:(offCon(N,c.pid,false)||{}).voided||null, recv:Object.entries(offFin(N,c.team).recv).filter(([x])=>x.includes(c.pid)).map(([x,v])=>[x,v.amt,v.got]) }; };
      const oc=offCfg(N); oc.cfg.ruleMode='modern'; return { ok:g('${keys.ok}'), fail:g('${keys.fail}'), fx:offPostRule(N).fx, late:(()=>{ const c=P.cases['${keys.fail}']; c.st='交渉中'; c.offers=[{ tm:2, n:'期限後', kind:'メジャー', G:5e6, yrs:1, aav:5e6, bonus:0, inc:0, opt:null, d:c.end-1, need:0.5 }]; const r=offPostAgree(N,c.id,0); c.st='不成立'; c.offers=[]; return { ok:r.ok, why:r.why }; })() }; })()`);
  rec('T22', res.fail.st === '不成立' && res.fail.team && !res.fail.mlbY && !res.late.ok && /期限/.test(res.late.why || '') && (start[keys.fail].end - start[keys.fail].start) === 45 ? 'PASS' : 'FAIL', { end: [start[keys.fail].start, start[keys.fail].end], fail: res.fail, lateAgree: res.late });
  rec('T29', res.fail.st === '不成立' && !res.fail.fee && res.fail.recv.length === 0 && res.fail.team ? 'PASS' : 'FAIL', { fail: res.fail });
  rec('T28', res.ok.fee && res.ok.fee.fx === 150 && res.ok.fee.yen === res.ok.fee.usd * 150 ? 'PASS' : (res.ok.fee ? 'FAIL' : 'UNVERIFIED'), { caseFx: res.ok.fee && res.ok.fee.fx, settingDuringNegotiation: 100, fee: res.ok.fee });
  // ---- T23：同じオフに再申請しない（記録は残る） ----
  const t23 = await B.ev(`(()=>{ const N=CUR_N, P=offPostStore(N), c=P.cases['${keys.fail}']; const before=Object.keys(P.cases).length; P.d.wish=null; offPostWishes(N); const after=Object.keys(P.cases).filter(k=>P.cases[k].pid===c.pid&&P.cases[k].y===c.y).length; return { done:P.done[c.pid], casesForPlayer:after, talk:P.talk[c.pid] }; })()`);
  rec('T23', t23.casesForPlayer === 1 && (t23.done || []).some(x => x.r === '不成立') ? 'PASS' : 'FAIL', t23);
  // 入金の日まで → T30
  if (res.ok.fee) await toDay(B, res.ok.fee.due + 1);
  const t30 = await B.ev(`(()=>{ const N=CUR_N, P=offPostStore(N), c=P.cases['${keys.ok}'], F=offFin(N,c.team), tx=offTxStore(N).tx['${keys.ok}:move']; const news=(N.S.news||[]).filter(x=>JSON.stringify(x).includes('メジャー移籍')&&JSON.stringify(x).includes(tmName(N,c.pid))).length; const a=P.abroad[c.pid];
      return { st:c.st, fee:c.fee, tx:tx&&tx.res, team:N.L.players[c.pid].team, hx:(N.L.players[c.pid].hx||[]).slice(-1), abroad:a&&[a.tn,a.con.kind,a.con.G,a.con.yrs], recv:F.recv['post:'+c.y+':'+c.pid+':fee'], retain:F.retain, cash:offCash(N,c.team), comp:offConStore(N).comp['postfee:'+c.id+':recv'], news }; })()`);
  const json1 = await B.p.evaluate(() => JSON.stringify(window.__game.state));
  const B2 = await load(file, json1, 42);
  const t30b = await B2.ev(`(()=>{ const N=window.__game.state.npb; CUR_N=N; const P=offPostStore(N), c=P.cases['${keys.ok}']; offPostCollect(N,c); return { cash:offCash(N,c.team), got:c.fee&&c.fee.got, audit:offAudit(N).err }; })()`);
  rec('T30', t30.st === '合意' && t30.fee && t30.fee.got && t30.tx && t30.tx.ok && t30.team === null && t30.recv && t30.recv.got && t30.comp && t30.comp.amt === t30.fee.yen && t30.fee.split.use + t30.fee.split.retain === t30.fee.yen && t30b.cash === t30.cash && !t30b.audit.length ? 'PASS' : (t30.fee ? 'FAIL' : 'UNVERIFIED'), { afterCollect: t30, afterReload: t30b });
  await B2.b.close();
  // ---- T26 / T077：実際に発生した追加の譲渡金だけ・未行使のオプションは0・帰国は古巣へ自動で戻らない・海外の成績はNPBの記録に入れない ----
  const t26 = await B.ev(`(()=>{ const N=CUR_N, S=N.S, y=S.y, P=offPostStore(N), c=P.cases['${keys.ok}']; if (!c.fee) return { none:1 }; const a=P.abroad[c.pid], p=N.L.players[c.pid]; const set=v=>{ for (const k of ['con','pow','eye','spd','fld','arm','vel','ctl','sta','brk']) if (p[k]!=null) p[k]=v; };
      const cb0=JSON.stringify(p.cb||null), cy0=(p.cy||[]).length; const recv0=Object.keys(offFin(N,c.team).recv).length;
      a.con.inc=2e6; a.con.yrs=1; a.con.opt={ by:'球団', sal:6e6, y:y+2 }; a.y0=y-1; set(20); S.y=y; offAbroadYear(N); const ev1=a.ev.slice(), recv1=Object.keys(offFin(N,c.team).recv).length, st1=a.st;
      return { ev1, recvAdded1:recv1-recv0, st1, optUsed:a.con.opt?a.con.opt.used:null, cbSame:JSON.stringify(p.cb||null)===cb0, cySame:(p.cy||[]).length===cy0, season:a.seasons[y] }; })()`);
  const t26b = await B.ev(`(()=>{ const N=CUR_N, S=N.S, y=S.y, P=offPostStore(N); const c2=Object.values(P.cases).find(c=>c.st==='合意'&&c.fee&&c.id!=='${keys.ok}')||P.cases['${keys.ok}']; const a=P.abroad[c2.pid], p=N.L.players[c2.pid]; for (const k of ['con','pow','eye','spd','fld','arm','vel','ctl','sta','brk']) if (p[k]!=null) p[k]=99; a.st='在籍'; a.con={ kind:'メジャー', G:10e6, yrs:3, aav:3e6, bonus:0, inc:3e6, opt:null, cur:'USD', fx:150 }; a.y0=y-1; delete a.seasons[y]; const r0=Object.keys(offFin(N,c2.team).recv).length; offAbroadYear(N); return { ev:a.ev.slice(-3), recvAdded:Object.keys(offFin(N,c2.team).recv).length-r0, sup:Object.entries(offFin(N,c2.team).recv).filter(([k])=>k.includes(':sup:')).map(([k,v])=>[k,v.amt,v.got]) }; })()`);
  rec('T26', !t26.none && t26.recvAdded1 === 0 && t26b.recvAdded >= 1 && t26b.sup.every(x => x[2]) ? 'PASS' : (t26.none ? 'UNVERIFIED' : 'FAIL'), { poorSeason: t26, goodSeason: t26b });
  const t077 = await B.ev(`(()=>{ const N=CUR_N, S=N.S, y=S.y, P=offPostStore(N), a=P.abroad[Object.values(P.cases).find(c=>c.id==='${keys.ok}').pid]; const B=(P.back[y]||{})[a.pid]; if (!B) return { st:a.st, none:1 }; offBackCpu(N); delete B.offers[a.from]; for (const t of Object.keys(B.offers)) if (t===a.from) delete B.offers[t]; const from=a.from; offBackDecide(N); const p=N.L.players[a.pid]; return { from, res:B.res, team:p.team, mlbY:p.mlbY||null, st:a.st, offers:Object.keys(B.offers) }; })()`);
  rec('T077', t26.optUsed === 0 && t26.ev1.some(e => e[1] === 'オプション不行使') && !t26.ev1.some(e => e[1] === '追加の譲渡金') && t26.cbSame && t26.cySame && t30b.cash === t30.cash && (t077.none ? false : (t077.res && (t077.res.how === '提示なし' || t077.team !== t077.from))) ? 'PASS' : (t077.none ? 'PARTIAL' : 'FAIL'), { option: { used: t26.optUsed, events: t26.ev1 }, npbRecordUnchanged: [t26.cbSame, t26.cySame], reloadCash: [t30.cash, t30b.cash], back: t077 });
  await B.b.close();
  // ---- 実際の運用：2回のオフ（1回目で海外へ移った選手が2回目に1年目の推計と出来事を持つ） ----
  const B4 = await load(file, json0, 44); const tr = Date.now();
  await toMd(B4, 119); const off1 = await B4.ev(`(()=>{ const N=CUR_N, P=offPostStore(N); return { y:N.S.y, cases:Object.values(P.cases).map(c=>[tmName(N,c.pid),TEAM[c.team].short,c.kind,c.st,c.fee?c.fee.usd:null]), page:richLines(offPage(N)).filter(s=>/NaN|undefined/.test(s)).slice(0,3), pp:Object.keys(P.cases).slice(0,3).flatMap(k=>richLines(offPostPage(N,k))).filter(s=>/NaN|undefined/.test(s)).slice(0,3), audit:offAudit(N).err }; })()`);
  await B4.ev(`(()=>{ const N=CUR_N; for (const r of offRenList(N)) offRenAuto(N,r.id); })()`);
  await toMd(B4, 119, (await B4.ev(`${N0}.S.y`)) + 1);
  const off2 = await B4.ev(`(()=>{ const N=CUR_N, P=offPostStore(N); return { y:N.S.y, abroad:Object.values(P.abroad).map(a=>[a.n,a.tn,a.st,Object.keys(a.seasons),a.ev.map(e=>e[1])]), cases:Object.values(P.cases).filter(c=>c.y===N.S.y).map(c=>[tmName(N,c.pid),c.kind,c.st]), unpaid:Object.values(P.cases).filter(c=>c.fee&&!c.fee.got&&tmNowDay(N)>c.fee.due).length, audit:offAudit(N).err, page:richLines(offPage(N)).filter(s=>/NaN|undefined/.test(s)).slice(0,3) }; })()`);
  rec('OFF-P1c-REAL', !off1.audit.length && !off2.audit.length && !off1.page.length && !off1.pp.length && !off2.page.length && off2.unpaid === 0 && off1.cases.every(c => !['承認待ち', '希望', '交渉中'].includes(c[3])) ? 'PASS' : 'FAIL', { off1, off2, sec: Math.round((Date.now() - tr) / 1000) });
  R.pageErrors = [...B.errs, ...B2.errs, ...B4.errs].slice(0, 8); R.sec = Math.round((Date.now() - t0) / 1000);
  await B4.b.close(); fs.writeFileSync(out, JSON.stringify(R, null, 1));
})().catch(e => { console.error('FAIL', e); R.crash = String(e.stack || e); fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); process.exit(1); });
